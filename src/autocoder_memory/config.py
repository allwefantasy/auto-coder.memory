"""
配置管理
支持环境变量和 .env 文件
"""

import os
from pathlib import Path
from typing import Optional
from pydantic_settings import BaseSettings, SettingsConfigDict


# models.json 默认搜索路径（按优先级排序）
DEFAULT_MODEL_FILE_PATHS = [
    "./models.json",                           # 当前目录
    "~/.auto-coder/keys/models.json",          # auto-coder 默认配置目录
    "~/.auto-coder/models.json",               # auto-coder 备选目录
]


def find_model_file() -> Optional[str]:
    """
    自动查找 models.json 配置文件
    
    按以下顺序搜索:
    1. 当前目录 ./models.json
    2. ~/.auto-coder/keys/models.json
    3. ~/.auto-coder/models.json
    
    Returns:
        找到的文件路径，未找到返回 None
    """
    for path in DEFAULT_MODEL_FILE_PATHS:
        expanded_path = Path(path).expanduser()
        if expanded_path.exists():
            return str(expanded_path.resolve())
    return None


class Settings(BaseSettings):
    """应用配置"""
    
    model_config = SettingsConfigDict(
        env_prefix="MEMORY_",
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )
    
    # 服务配置
    host: str = "0.0.0.0"
    port: int = 8080
    workers: int = 1
    reload: bool = False
    log_level: str = "info"
    
    # 数据存储
    data_root: str = "./data"
    
    # LLM 配置
    model: str = "deepseek-chat"
    model_file: Optional[str] = None  # models.json 路径，不设置时自动搜索
    emb_model: Optional[str] = None
    recall_model: Optional[str] = None
    chunk_model: Optional[str] = None
    qa_model: Optional[str] = None
    
    # RAG 配置
    rag_context_window_limit: int = 120000
    full_text_ratio: float = 0.7
    segment_ratio: float = 0.2
    rag_doc_filter_relevance: int = 0
    enable_hybrid_index: bool = False
    disable_auto_window: bool = False
    disable_segment_reorder: bool = False
    index_filter_workers: int = 100
    index_filter_file_num: int = 10
    hybrid_index_max_output_tokens: int = 1000000
    tokenizer_path: Optional[str] = None
    required_exts: Optional[str] = None
    
    # CORS 配置
    cors_origins: str = "*"
    cors_allow_credentials: bool = True
    cors_allow_methods: str = "*"
    cors_allow_headers: str = "*"
    
    # API 密钥（可选）
    api_key: Optional[str] = None


def get_settings() -> Settings:
    """
    获取配置实例
    
    如果未显式配置 model_file，会自动搜索以下位置:
    1. ./models.json
    2. ~/.auto-coder/keys/models.json
    3. ~/.auto-coder/models.json
    """
    settings = Settings()
    
    # 如果未配置 model_file，自动搜索
    if not settings.model_file:
        found_path = find_model_file()
        if found_path:
            settings.model_file = found_path
    
    return settings

