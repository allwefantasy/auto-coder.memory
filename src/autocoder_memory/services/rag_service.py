"""
RAG Service - RAG 查询服务
完整参考 auto-coder.rag 的 handle_run_command 实现
"""

import os
import hashlib
import json
import importlib.resources as resources
from pathlib import Path
from dataclasses import dataclass, field
from typing import List, Dict, Any, Optional, Generator, Tuple

from loguru import logger

# auto-coder imports
import byzerllm
from autocoder.common import AutoCoderArgs
from autocoder.rag.long_context_rag import LongContextRAG
from autocoder.common.llms import LLMManager
from autocoder.rag.variable_holder import VariableHolder
from tokenizers import Tokenizer


def load_tokenizer() -> Optional[str]:
    """
    加载默认的 tokenizer
    参考 autocoder.rag.terminal.bootstrap.load_tokenizer
    
    Returns:
        tokenizer 文件路径，加载失败返回 None
    """
    try:
        # 如果已经加载过，直接返回
        if VariableHolder.TOKENIZER_PATH and VariableHolder.TOKENIZER_MODEL:
            return VariableHolder.TOKENIZER_PATH
        
        tokenizer_path = str(resources.files("autocoder") / "data" / "tokenizer.json")
        VariableHolder.TOKENIZER_PATH = tokenizer_path
        VariableHolder.TOKENIZER_MODEL = Tokenizer.from_file(tokenizer_path)
        logger.info(f"Tokenizer loaded from: {tokenizer_path}")
        return tokenizer_path
    except FileNotFoundError:
        logger.warning("Default tokenizer not found in autocoder package")
        return None
    except Exception as e:
        logger.warning(f"Failed to load tokenizer: {e}")
        return None


@dataclass
class RAGConfig:
    """RAG 配置"""
    # LLM 配置
    model: str = "deepseek-chat"
    model_file: Optional[str] = None
    emb_model: Optional[str] = None
    recall_model: Optional[str] = None
    chunk_model: Optional[str] = None
    qa_model: Optional[str] = None
    
    # RAG 参数
    rag_context_window_limit: int = 120000
    full_text_ratio: float = 0.7
    segment_ratio: float = 0.2
    rag_doc_filter_relevance: int = 0
    
    # 索引参数
    enable_hybrid_index: bool = False
    disable_auto_window: bool = False
    disable_segment_reorder: bool = False
    index_filter_workers: int = 100
    index_filter_file_num: int = 10
    hybrid_index_max_output_tokens: int = 1000000
    
    # 其他
    tokenizer_path: Optional[str] = None
    required_exts: Optional[str] = None  # 如 ".json,.md"


def generate_unique_name_from_path(path: str) -> str:
    """
    从路径生成唯一名称（MD5哈希）
    完全复制自 autocoder.rag.terminal.utils
    """
    if not path:
        return ""
    normalized_path = os.path.normpath(os.path.abspath(path))
    return hashlib.md5(normalized_path.encode("utf-8")).hexdigest()


class RAGService:
    """
    RAG 查询服务
    完整参考 handle_run_command 实现
    
    主要步骤:
    1. 读取查询内容
    2. 设置 product_mode (lite)
    3. 创建 AutoCoderArgs
    4. 生成 rag_build_name
    5. 初始化 LLM (_setup_llm_lite)
    6. 创建 RAG 实例（LongContextRAG）- 每个 project_path 缓存一个实例
    7. 执行查询 stream_chat_oai
    8. 处理结果
    """
    
    def __init__(self, data_root: str, config: RAGConfig):
        """
        初始化 RAG 服务
        
        Args:
            data_root: 数据存储根目录
            config: RAG 配置
        """
        self.data_root = Path(data_root)
        self.config = config
        
        # 初始化 tokenizer（参考 bootstrap.py）
        if not config.tokenizer_path:
            loaded_path = load_tokenizer()
            if loaded_path:
                self.config.tokenizer_path = loaded_path
        
        self.llm_manager = LLMManager(
            models_json_path=config.model_file if config.model_file else None
        )
        
        # 缓存 LLM 实例（所有项目共享）
        self._llm: Optional[byzerllm.SimpleByzerLLM] = None
        
        # 缓存 RAG 实例：project_path -> LongContextRAG
        self._rag_cache: Dict[str, LongContextRAG] = {}
        
        logger.info(f"RAGService initialized with data_root: {self.data_root}")
        logger.info(f"RAG config: model={config.model}, context_window={config.rag_context_window_limit}")
        logger.info(f"Tokenizer path: {self.config.tokenizer_path}")
    
    def _get_project_path(self, org_id: str, project_id: str) -> str:
        """获取项目完整路径"""
        return str(self.data_root / org_id / project_id)
    
    def _deploy_simple_llm(self, model_name: str) -> byzerllm.SimpleByzerLLM:
        """
        部署单个 SimpleByzerLLM 模型
        完全复制自 _setup_llm_lite 中的 deploy_simple_llm
        """
        model_info = self.llm_manager.get_model_info(model_name, "lite")
        if not model_info:
            raise ValueError(f"模型 {model_name} 不存在，请检查 model_file 配置")
        
        model = byzerllm.SimpleByzerLLM(default_model_name=model_name)
        model.deploy(
            model_path="",
            pretrained_model_type=model_info["model_type"],
            udf_name=model_name,
            infer_params={
                "saas.base_url": model_info["base_url"],
                "saas.api_key": model_info["api_key"],
                "saas.model": model_info["model_name"],
                "saas.is_reasoning": model_info.get("is_reasoning", False),
                "saas.max_output_tokens": model_info.get("max_output_tokens", 8096),
            },
        )
        return model
    
    def _setup_llm(self) -> byzerllm.SimpleByzerLLM:
        """
        设置 LLM（Lite 模式）- 使用缓存
        完全复制自 _setup_llm_lite
        """
        # 如果已有缓存的 LLM，直接返回
        if self._llm is not None:
            return self._llm
        
        # 部署主模型
        llm = self._deploy_simple_llm(self.config.model)
        
        # 部署子模型（如果指定）
        if self.config.recall_model:
            llm.setup_sub_client(
                "recall_model", 
                self._deploy_simple_llm(self.config.recall_model)
            )
        
        if self.config.chunk_model:
            llm.setup_sub_client(
                "chunk_model", 
                self._deploy_simple_llm(self.config.chunk_model)
            )
        
        if self.config.qa_model:
            llm.setup_sub_client(
                "qa_model", 
                self._deploy_simple_llm(self.config.qa_model)
            )
        
        if self.config.emb_model:
            llm.setup_sub_client(
                "emb_model", 
                self._deploy_simple_llm(self.config.emb_model)
            )
        
        # 启用 hybrid_index 时必须有 emb_model
        if self.config.enable_hybrid_index:
            if not self.config.emb_model:
                raise ValueError(
                    "When enable_hybrid_index is true, an 'emb' model must be specified"
                )
        
        # 缓存 LLM 实例
        self._llm = llm
        return llm
    
    def _get_or_create_rag(self, project_path: str) -> LongContextRAG:
        """
        获取或创建 RAG 实例（使用缓存）
        
        Args:
            project_path: 项目路径
            
        Returns:
            LongContextRAG 实例
        """
        # 如果缓存中已有，直接返回
        if project_path in self._rag_cache:
            logger.debug(f"Using cached RAG instance for: {project_path}")
            return self._rag_cache[project_path]
        
        # 创建新的 RAG 实例
        logger.info(f"Creating new RAG instance for: {project_path}")
        
        auto_coder_args = self._create_auto_coder_args(project_path)
        llm = self._setup_llm()
        
        rag = LongContextRAG(
            llm=llm,
            args=auto_coder_args,
            path=project_path,
            tokenizer_path=self.config.tokenizer_path,
        )
        
        # 缓存实例
        self._rag_cache[project_path] = rag
        logger.info(f"RAG instance cached, total cached: {len(self._rag_cache)}")
        
        return rag
    
    def close_rag(self, org_id: str, project_id: str) -> bool:
        """
        关闭并移除指定项目的 RAG 实例
        
        Args:
            org_id: 组织 ID
            project_id: 项目 ID
            
        Returns:
            是否成功关闭
        """
        project_path = self._get_project_path(org_id, project_id)
        if project_path in self._rag_cache:
            try:
                self._rag_cache[project_path].close()
                del self._rag_cache[project_path]
                logger.info(f"Closed RAG instance for: {project_path}")
                return True
            except Exception as e:
                logger.error(f"Error closing RAG instance: {e}")
                return False
        return False
    
    def close_all(self):
        """关闭所有 RAG 实例"""
        for project_path, rag in list(self._rag_cache.items()):
            try:
                rag.close()
                logger.info(f"Closed RAG instance for: {project_path}")
            except Exception as e:
                logger.error(f"Error closing RAG instance for {project_path}: {e}")
        self._rag_cache.clear()
        logger.info("All RAG instances closed")
    
    def _create_auto_coder_args(self, project_path: str) -> AutoCoderArgs:
        """
        创建 AutoCoderArgs
        完全复制自 handle_run_command 中的参数配置
        """
        auto_coder_args = AutoCoderArgs(
            source_dir=project_path,
            rag_context_window_limit=self.config.rag_context_window_limit,
            full_text_ratio=self.config.full_text_ratio,
            segment_ratio=self.config.segment_ratio,
            rag_doc_filter_relevance=self.config.rag_doc_filter_relevance,
            required_exts=self.config.required_exts or "",
            enable_hybrid_index=self.config.enable_hybrid_index,
            disable_auto_window=self.config.disable_auto_window,
            disable_segment_reorder=self.config.disable_segment_reorder,
            model=self.config.model,
            emb_model=self.config.emb_model or "",  # AutoCoderArgs 需要字符串，不能是 None
            product_mode="lite",  # 使用 lite 模式
            model_file=self.config.model_file,
            hybrid_index_max_output_tokens=self.config.hybrid_index_max_output_tokens,
            rag_run_once=True,  # 一次性执行模式
            index_filter_workers=self.config.index_filter_workers,
            index_filter_file_num=self.config.index_filter_file_num,
        )
        
        # 生成 RAG build name
        auto_coder_args.rag_build_name = generate_unique_name_from_path(project_path)
        
        return auto_coder_args
    
    def search_memories(
        self,
        org_id: str,
        project_id: str,
        query: str,
        only_contexts: bool = False,
    ) -> Dict[str, Any]:
        """
        搜索记忆
        完整参考 handle_run_command 的流程实现
        
        Args:
            org_id: 组织 ID
            project_id: 项目 ID
            query: 查询内容
            only_contexts: 是否只返回上下文文档（不生成答案）
            
        Returns:
            搜索结果字典
        """
        # 步骤1: 验证查询内容
        if not query or not query.strip():
            raise ValueError("查询内容不能为空")
        
        # 步骤2: 获取项目路径
        project_path = self._get_project_path(org_id, project_id)
        if not os.path.exists(project_path):
            raise FileNotFoundError(f"项目 {org_id}/{project_id} 不存在")
        
        logger.info(f"Searching memories in {project_path}")
        logger.info(f"Query: {query[:100]}...")
        
        # 步骤3: 获取或创建 RAG 实例（使用缓存）
        rag = self._get_or_create_rag(project_path)
        
        # 步骤4: 执行查询
        if only_contexts:
            # 只返回相关文档上下文
            request_query = json.dumps({
                "query": query,
                "only_contexts": True
            }, ensure_ascii=False)
            conversations = [{"role": "user", "content": request_query}]
        else:
            conversations = [{"role": "user", "content": query}]
        
        try:
            result_generator, contexts = rag.stream_chat_oai(conversations)
            
            # 步骤5: 处理结果
            return self._process_search_results(
                result_generator, 
                contexts, 
                only_contexts,
            )
            
        except Exception as e:
            logger.error(f"RAG 查询错误: {str(e)}")
            raise RuntimeError(f"RAG 查询错误: {str(e)}")
    
    def search_memories_stream(
        self,
        org_id: str,
        project_id: str,
        query: str,
    ) -> Generator[Tuple[str, Dict[str, Any]], None, None]:
        """
        流式搜索记忆
        
        Yields:
            (chunk_content, metadata) 元组
        """
        # 验证
        if not query or not query.strip():
            raise ValueError("查询内容不能为空")
        
        project_path = self._get_project_path(org_id, project_id)
        if not os.path.exists(project_path):
            raise FileNotFoundError(f"项目 {org_id}/{project_id} 不存在")
        
        logger.info(f"Stream searching memories in {project_path}")
        
        # 获取或创建 RAG 实例（使用缓存）
        rag = self._get_or_create_rag(project_path)
        
        conversations = [{"role": "user", "content": query}]
        
        result_generator, contexts = rag.stream_chat_oai(conversations)
        
        for chunk, meta in result_generator:
            metadata = {}
            if meta is not None:
                metadata = {
                    "input_tokens": getattr(meta, 'input_tokens_count', 0),
                    "generated_tokens": getattr(meta, 'generated_tokens_count', 0),
                    "reasoning_content": getattr(meta, 'reasoning_content', None),
                    "finish_reason": getattr(meta, 'finish_reason', None),
                }
            yield chunk, metadata
        
        # 最后返回上下文信息
        yield "", {"contexts": contexts, "type": "final"}
    
    def _process_search_results(
        self,
        result_generator,
        contexts: List[str],
        only_contexts: bool,
    ) -> Dict[str, Any]:
        """处理搜索结果"""
        
        # 收集所有输出
        full_content = ""
        reasoning_contents = []
        total_input_tokens = 0
        total_generated_tokens = 0
        
        for chunk, meta in result_generator:
            full_content += chunk
            if meta is not None:
                total_input_tokens = getattr(meta, 'input_tokens_count', 0)
                total_generated_tokens = getattr(meta, 'generated_tokens_count', 0)
                reasoning = getattr(meta, 'reasoning_content', None)
                if reasoning:
                    reasoning_contents.append(reasoning)
        
        if only_contexts:
            # 解析 only_contexts 模式的返回
            try:
                contexts_data = json.loads(full_content)
                return {
                    "type": "contexts",
                    "contexts": contexts_data,
                    "sources": contexts,
                    "usage": {
                        "input_tokens": total_input_tokens,
                        "generated_tokens": total_generated_tokens,
                    }
                }
            except json.JSONDecodeError:
                return {
                    "type": "contexts",
                    "content": full_content,
                    "sources": contexts,
                    "usage": {
                        "input_tokens": total_input_tokens,
                        "generated_tokens": total_generated_tokens,
                    }
                }
        else:
            # 完整问答模式
            return {
                "type": "answer",
                "content": full_content,
                "sources": contexts,
                "reasoning": reasoning_contents,
                "usage": {
                    "input_tokens": total_input_tokens,
                    "generated_tokens": total_generated_tokens,
                }
            }

