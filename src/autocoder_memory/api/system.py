"""
System API 路由
健康检查和指标接口
"""

import time
import psutil
from fastapi import APIRouter, Request
from fastapi.responses import Response
from pydantic import BaseModel
from typing import Dict, Any

router = APIRouter()

# 服务启动时间
_start_time = time.time()


class MetricsResponse(BaseModel):
    """指标响应"""
    uptime_seconds: float
    memory_usage_mb: float
    cpu_percent: float
    projects_count: int
    total_memories: int


@router.get("/health")
async def health_check():
    """
    Health check endpoint.
    
    Returns 200 if the service is healthy.
    """
    return Response(status_code=200, content="OK")


@router.get("/metrics", response_model=MetricsResponse)
async def get_metrics(req: Request):
    """
    Get service metrics.
    
    Returns various metrics about the service including uptime,
    memory usage, and data statistics.
    """
    project_service = req.app.state.project_service
    memory_service = req.app.state.memory_service
    settings = req.app.state.settings
    
    # 计算运行时间
    uptime = time.time() - _start_time
    
    # 获取内存使用
    process = psutil.Process()
    memory_mb = process.memory_info().rss / 1024 / 1024
    
    # 获取 CPU 使用率
    cpu_percent = process.cpu_percent()
    
    # 统计项目和记忆数量
    projects_count = 0
    total_memories = 0
    
    try:
        import os
        from pathlib import Path
        
        data_root = Path(settings.data_root)
        if data_root.exists():
            for org_dir in data_root.iterdir():
                if org_dir.is_dir():
                    for project_dir in org_dir.iterdir():
                        if project_dir.is_dir() and (project_dir / ".meta.json").exists():
                            projects_count += 1
                            # 统计记忆
                            episodic_path = project_dir / "episodic"
                            semantic_path = project_dir / "semantic"
                            if episodic_path.exists():
                                total_memories += len(list(episodic_path.glob("*.json")))
                            if semantic_path.exists():
                                total_memories += len(list(semantic_path.glob("*.json")))
    except Exception:
        pass
    
    return MetricsResponse(
        uptime_seconds=uptime,
        memory_usage_mb=round(memory_mb, 2),
        cpu_percent=round(cpu_percent, 2),
        projects_count=projects_count,
        total_memories=total_memories,
    )


@router.get("/")
async def root():
    """
    Root endpoint.
    
    Returns basic service information.
    """
    return {
        "service": "autocoder-memory",
        "version": "0.1.0",
        "description": "MemMachine API implementation with auto-coder RAG backend",
        "docs": "/docs",
        "health": "/health",
        "metrics": "/metrics",
    }

