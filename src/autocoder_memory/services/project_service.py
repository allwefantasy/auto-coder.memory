"""
Project Service - 项目管理服务
负责项目的创建、获取、列表、删除等操作
"""

import os
import json
import shutil
from pathlib import Path
from datetime import datetime
from typing import List, Optional, Dict, Any

from loguru import logger

from ..models.project import (
    ProjectConfig,
    ProjectResponse,
    GetEpisodeCountResponse,
)


class ProjectService:
    """
    项目管理服务
    
    项目存储结构:
    {data_root}/{org_id}/{project_id}/
        ├── .meta.json          # 项目元数据
        ├── episodic/           # 情景记忆目录
        │   ├── {id}.json
        │   └── ...
        └── semantic/           # 语义记忆目录
            ├── {id}.json
            └── ...
    """
    
    def __init__(self, data_root: str):
        """
        初始化项目服务
        
        Args:
            data_root: 数据存储根目录
        """
        self.data_root = Path(data_root)
        self.data_root.mkdir(parents=True, exist_ok=True)
        logger.info(f"ProjectService initialized with data_root: {self.data_root}")
    
    def _get_project_path(self, org_id: str, project_id: str) -> Path:
        """获取项目路径"""
        return self.data_root / org_id / project_id
    
    def _get_meta_path(self, org_id: str, project_id: str) -> Path:
        """获取项目元数据文件路径"""
        return self._get_project_path(org_id, project_id) / ".meta.json"
    
    def _validate_id(self, id_value: str, id_name: str) -> None:
        """验证 ID 格式"""
        if not id_value:
            raise ValueError(f"{id_name} cannot be empty")
        if "/" in id_value:
            raise ValueError(f"{id_name} cannot contain slashes")
        # 允许字母、数字、下划线、连字符和 Unicode 字符
        # 这里简单验证，不做复杂的 Unicode 检查
    
    def create_project(
        self,
        org_id: str,
        project_id: str,
        description: str = "",
        config: Optional[ProjectConfig] = None
    ) -> ProjectResponse:
        """
        创建项目
        
        Args:
            org_id: 组织 ID
            project_id: 项目 ID
            description: 项目描述
            config: 项目配置
            
        Returns:
            ProjectResponse: 创建的项目信息
            
        Raises:
            ValueError: ID 格式无效
            FileExistsError: 项目已存在
        """
        # 验证 ID
        self._validate_id(org_id, "org_id")
        self._validate_id(project_id, "project_id")
        
        project_path = self._get_project_path(org_id, project_id)
        meta_path = self._get_meta_path(org_id, project_id)
        
        # 检查项目是否已存在
        if meta_path.exists():
            raise FileExistsError(
                f"Project {org_id}/{project_id} already exists"
            )
        
        # 创建目录结构
        project_path.mkdir(parents=True, exist_ok=True)
        (project_path / "episodic").mkdir(exist_ok=True)
        (project_path / "semantic").mkdir(exist_ok=True)
        
        # 准备配置
        if config is None:
            config = ProjectConfig()
        
        created_at = datetime.now().isoformat()
        
        # 写入元数据
        meta = {
            "org_id": org_id,
            "project_id": project_id,
            "description": description,
            "config": config.model_dump(),
            "created_at": created_at,
        }
        
        with open(meta_path, "w", encoding="utf-8") as f:
            json.dump(meta, f, ensure_ascii=False, indent=2)
        
        logger.info(f"Created project: {org_id}/{project_id}")
        
        return ProjectResponse(
            org_id=org_id,
            project_id=project_id,
            description=description,
            config=config,
            created_at=created_at,
        )
    
    def get_project(self, org_id: str, project_id: str) -> ProjectResponse:
        """
        获取项目信息
        
        Args:
            org_id: 组织 ID
            project_id: 项目 ID
            
        Returns:
            ProjectResponse: 项目信息
            
        Raises:
            FileNotFoundError: 项目不存在
        """
        meta_path = self._get_meta_path(org_id, project_id)
        
        if not meta_path.exists():
            raise FileNotFoundError(
                f"Project {org_id}/{project_id} not found"
            )
        
        with open(meta_path, "r", encoding="utf-8") as f:
            meta = json.load(f)
        
        return ProjectResponse(
            org_id=meta["org_id"],
            project_id=meta["project_id"],
            description=meta.get("description", ""),
            config=ProjectConfig(**meta.get("config", {})),
            created_at=meta.get("created_at"),
        )
    
    def list_projects(self, org_id: str) -> List[ProjectResponse]:
        """
        列出组织下所有项目
        
        Args:
            org_id: 组织 ID
            
        Returns:
            List[ProjectResponse]: 项目列表
        """
        org_path = self.data_root / org_id
        
        if not org_path.exists():
            return []
        
        projects = []
        for project_dir in org_path.iterdir():
            if project_dir.is_dir():
                meta_path = project_dir / ".meta.json"
                if meta_path.exists():
                    try:
                        project = self.get_project(org_id, project_dir.name)
                        projects.append(project)
                    except Exception as e:
                        logger.warning(
                            f"Failed to load project {org_id}/{project_dir.name}: {e}"
                        )
        
        return projects
    
    def delete_project(self, org_id: str, project_id: str) -> bool:
        """
        删除项目
        
        Args:
            org_id: 组织 ID
            project_id: 项目 ID
            
        Returns:
            bool: 是否删除成功
            
        Raises:
            FileNotFoundError: 项目不存在
        """
        project_path = self._get_project_path(org_id, project_id)
        
        if not project_path.exists():
            raise FileNotFoundError(
                f"Project {org_id}/{project_id} not found"
            )
        
        shutil.rmtree(project_path)
        logger.info(f"Deleted project: {org_id}/{project_id}")
        
        # 如果组织目录为空，也删除
        org_path = self.data_root / org_id
        if org_path.exists() and not any(org_path.iterdir()):
            org_path.rmdir()
            logger.info(f"Deleted empty organization directory: {org_id}")
        
        return True
    
    def get_episode_count(self, org_id: str, project_id: str) -> GetEpisodeCountResponse:
        """
        获取情景记忆数量
        
        Args:
            org_id: 组织 ID
            project_id: 项目 ID
            
        Returns:
            GetEpisodeCountResponse: 数量信息
        """
        project_path = self._get_project_path(org_id, project_id)
        episodic_path = project_path / "episodic"
        
        if not episodic_path.exists():
            return GetEpisodeCountResponse(
                org_id=org_id,
                project_id=project_id,
                count=0
            )
        
        count = len(list(episodic_path.glob("*.json")))
        
        return GetEpisodeCountResponse(
            org_id=org_id,
            project_id=project_id,
            count=count
        )
    
    def project_exists(self, org_id: str, project_id: str) -> bool:
        """检查项目是否存在"""
        meta_path = self._get_meta_path(org_id, project_id)
        return meta_path.exists()

