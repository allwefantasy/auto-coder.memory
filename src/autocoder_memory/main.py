"""
AutoCoder Memory API 主入口
MemMachine API 兼容实现，使用 auto-coder RAG 后端
"""

import os
import sys
from typing import Optional
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from loguru import logger

from .config import Settings, get_settings
from .services.project_service import ProjectService
from .services.memory_service import MemoryService
from .services.rag_service import RAGService, RAGConfig
from .api import projects, memories, system


def configure_logging(log_level: str):
    """配置日志"""
    logger.remove()
    logger.add(
        sys.stderr,
        format="<green>{time:YYYY-MM-DD HH:mm:ss}</green> | <level>{level: <8}</level> | <cyan>{name}</cyan>:<cyan>{function}</cyan>:<cyan>{line}</cyan> - <level>{message}</level>",
        level=log_level.upper(),
    )


def create_rag_config(settings: Settings) -> RAGConfig:
    """从 Settings 创建 RAGConfig"""
    return RAGConfig(
        model=settings.model,
        model_file=settings.model_file,
        emb_model=settings.emb_model,
        recall_model=settings.recall_model,
        chunk_model=settings.chunk_model,
        qa_model=settings.qa_model,
        rag_context_window_limit=settings.rag_context_window_limit,
        full_text_ratio=settings.full_text_ratio,
        segment_ratio=settings.segment_ratio,
        rag_doc_filter_relevance=settings.rag_doc_filter_relevance,
        enable_hybrid_index=settings.enable_hybrid_index,
        disable_auto_window=settings.disable_auto_window,
        disable_segment_reorder=settings.disable_segment_reorder,
        index_filter_workers=settings.index_filter_workers,
        index_filter_file_num=settings.index_filter_file_num,
        hybrid_index_max_output_tokens=settings.hybrid_index_max_output_tokens,
        tokenizer_path=settings.tokenizer_path,
        required_exts=settings.required_exts,
    )


@asynccontextmanager
async def lifespan(app: FastAPI):
    """应用生命周期管理"""
    settings: Settings = app.state.settings
    
    logger.info("Starting AutoCoder Memory API...")
    logger.info(f"Data root: {settings.data_root}")
    logger.info(f"Model: {settings.model}")
    
    # 确保数据目录存在
    os.makedirs(settings.data_root, exist_ok=True)
    
    # 初始化服务
    app.state.project_service = ProjectService(settings.data_root)
    app.state.memory_service = MemoryService(settings.data_root)
    
    # 初始化 RAG 服务（如果配置了 model_file）
    if settings.model_file and os.path.exists(settings.model_file):
        try:
            logger.info(f"Found model_file: {settings.model_file}")
            rag_config = create_rag_config(settings)
            app.state.rag_service = RAGService(settings.data_root, rag_config)
            logger.info("RAG service initialized successfully")
        except Exception as e:
            logger.warning(f"Failed to initialize RAG service: {e}")
            logger.warning("Search functionality will be disabled")
            app.state.rag_service = None
    else:
        from .config import DEFAULT_MODEL_FILE_PATHS
        logger.warning("model_file not found, RAG service disabled")
        logger.warning(f"Searched locations: {DEFAULT_MODEL_FILE_PATHS}")
        logger.warning("To enable search, create models.json in one of the above locations")
        logger.warning("Or set MEMORY_MODEL_FILE environment variable")
        app.state.rag_service = None
    
    logger.info("AutoCoder Memory API started successfully")
    
    yield
    
    # 清理
    logger.info("Shutting down AutoCoder Memory API...")


def create_app(settings: Optional[Settings] = None) -> FastAPI:
    """创建 FastAPI 应用"""
    if settings is None:
        settings = get_settings()
    
    configure_logging(settings.log_level)
    
    app = FastAPI(
        title="AutoCoder Memory API",
        description="MemMachine API implementation with auto-coder RAG backend",
        version="0.1.0",
        lifespan=lifespan,
    )
    
    # 存储配置
    app.state.settings = settings
    
    # CORS 中间件
    origins = settings.cors_origins.split(",") if settings.cors_origins != "*" else ["*"]
    app.add_middleware(
        CORSMiddleware,
        allow_origins=origins,
        allow_credentials=settings.cors_allow_credentials,
        allow_methods=settings.cors_allow_methods.split(",") if settings.cors_allow_methods != "*" else ["*"],
        allow_headers=settings.cors_allow_headers.split(",") if settings.cors_allow_headers != "*" else ["*"],
    )
    
    # API 密钥验证中间件（可选）
    if settings.api_key:
        @app.middleware("http")
        async def api_key_middleware(request: Request, call_next):
            # 跳过健康检查和根路径
            if request.url.path in ["/health", "/", "/docs", "/openapi.json", "/redoc"]:
                return await call_next(request)
            
            # 检查 API 密钥
            auth_header = request.headers.get("Authorization")
            if auth_header != f"Bearer {settings.api_key}":
                return JSONResponse(
                    status_code=401,
                    content={"error": "Unauthorized"}
                )
            
            return await call_next(request)
    
    # 注册路由
    app.include_router(system.router, tags=["System"])
    app.include_router(projects.router, prefix="/api/v2", tags=["Projects"])
    app.include_router(memories.router, prefix="/api/v2", tags=["Memories"])
    
    return app


# 创建默认应用实例
app = create_app()


def run():
    """运行服务"""
    import uvicorn
    
    settings = get_settings()
    
    logger.info(f"Starting server on {settings.host}:{settings.port}")
    
    uvicorn.run(
        "autocoder_memory.main:app",
        host=settings.host,
        port=settings.port,
        reload=settings.reload,
        log_level=settings.log_level,
        workers=settings.workers if not settings.reload else 1,
    )


if __name__ == "__main__":
    run()

