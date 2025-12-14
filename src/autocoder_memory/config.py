"""
配置管理
支持环境变量和 .env 文件
"""

import os
from typing import Optional
from pydantic_settings import BaseSettings, SettingsConfigDict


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
    model_file: Optional[str] = None  # models.json 路径
    emb_model: Optional[str] = None
    recall_model: Optional[str] = None
    chunk_model: Optional[str] = None
    qa_model: Optional[str] = None
    
    # RAG 配置
    rag_context_window_limit: int = 120000
    full_text_ratio: float = 0.7
    segment_ratio: float = 0.2
    rag_doc_filter_relevance: int = 2
    enable_hybrid_index: bool = False
    disable_auto_window: bool = False
    disable_segment_reorder: bool = False
    index_filter_workers: int = 1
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
    """获取配置实例"""
    return Settings()

