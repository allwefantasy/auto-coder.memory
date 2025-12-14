"""
Memory Service - 记忆管理服务
负责记忆的添加、列表、删除等操作
"""

import os
import json
import uuid
from pathlib import Path
from datetime import datetime
from typing import List, Optional, Dict, Any, Tuple

from loguru import logger

from ..models.memory import (
    EpisodicMemory,
    SemanticMemory,
    MemoryItem,
    ListMemoriesResponse,
)


class MemoryService:
    """
    记忆管理服务
    
    记忆存储结构:
    {project_path}/
        ├── episodic/           # 情景记忆
        │   ├── {id}.json
        │   └── ...
        └── semantic/           # 语义记忆
            ├── {id}.json
            └── ...
    """
    
    def __init__(self, data_root: str):
        """
        初始化记忆服务
        
        Args:
            data_root: 数据存储根目录
        """
        self.data_root = Path(data_root)
        logger.info(f"MemoryService initialized with data_root: {self.data_root}")
    
    def _get_project_path(self, org_id: str, project_id: str) -> Path:
        """获取项目路径"""
        return self.data_root / org_id / project_id
    
    def _get_memory_path(
        self, 
        org_id: str, 
        project_id: str, 
        memory_type: str
    ) -> Path:
        """获取记忆目录路径"""
        return self._get_project_path(org_id, project_id) / memory_type
    
    def _ensure_project_exists(self, org_id: str, project_id: str) -> None:
        """确保项目存在"""
        project_path = self._get_project_path(org_id, project_id)
        meta_path = project_path / ".meta.json"
        if not meta_path.exists():
            raise FileNotFoundError(
                f"Project {org_id}/{project_id} not found"
            )
    
    def add_episodic_memory(
        self,
        org_id: str,
        project_id: str,
        memory: EpisodicMemory
    ) -> str:
        """
        添加情景记忆
        
        Args:
            org_id: 组织 ID
            project_id: 项目 ID
            memory: 情景记忆
            
        Returns:
            str: 记忆 ID
        """
        self._ensure_project_exists(org_id, project_id)
        
        memory_id = memory.id or str(uuid.uuid4())
        timestamp = memory.timestamp or datetime.now().isoformat()
        
        memory_data = {
            "id": memory_id,
            "content": memory.content,
            "timestamp": timestamp,
            "metadata": memory.metadata,
            "type": "episodic",
        }
        
        memory_path = self._get_memory_path(org_id, project_id, "episodic")
        memory_path.mkdir(parents=True, exist_ok=True)
        
        file_path = memory_path / f"{memory_id}.json"
        with open(file_path, "w", encoding="utf-8") as f:
            json.dump(memory_data, f, ensure_ascii=False, indent=2)
        
        logger.debug(f"Added episodic memory: {org_id}/{project_id}/{memory_id}")
        return memory_id
    
    def add_episodic_memories(
        self,
        org_id: str,
        project_id: str,
        memories: List[EpisodicMemory]
    ) -> List[str]:
        """
        批量添加情景记忆
        
        Args:
            org_id: 组织 ID
            project_id: 项目 ID
            memories: 情景记忆列表
            
        Returns:
            List[str]: 记忆 ID 列表
        """
        return [
            self.add_episodic_memory(org_id, project_id, memory)
            for memory in memories
        ]
    
    def add_semantic_memory(
        self,
        org_id: str,
        project_id: str,
        memory: SemanticMemory
    ) -> str:
        """
        添加语义记忆
        
        Args:
            org_id: 组织 ID
            project_id: 项目 ID
            memory: 语义记忆
            
        Returns:
            str: 记忆 ID
        """
        self._ensure_project_exists(org_id, project_id)
        
        memory_id = memory.id or str(uuid.uuid4())
        
        memory_data = {
            "id": memory_id,
            "content": memory.content,
            "fact_type": memory.fact_type,
            "metadata": memory.metadata,
            "type": "semantic",
            "created_at": datetime.now().isoformat(),
        }
        
        memory_path = self._get_memory_path(org_id, project_id, "semantic")
        memory_path.mkdir(parents=True, exist_ok=True)
        
        file_path = memory_path / f"{memory_id}.json"
        with open(file_path, "w", encoding="utf-8") as f:
            json.dump(memory_data, f, ensure_ascii=False, indent=2)
        
        logger.debug(f"Added semantic memory: {org_id}/{project_id}/{memory_id}")
        return memory_id
    
    def add_semantic_memories(
        self,
        org_id: str,
        project_id: str,
        memories: List[SemanticMemory]
    ) -> List[str]:
        """
        批量添加语义记忆
        
        Args:
            org_id: 组织 ID
            project_id: 项目 ID
            memories: 语义记忆列表
            
        Returns:
            List[str]: 记忆 ID 列表
        """
        return [
            self.add_semantic_memory(org_id, project_id, memory)
            for memory in memories
        ]
    
    def list_memories(
        self,
        org_id: str,
        project_id: str,
        memory_type: Optional[str] = None,
        limit: int = 100,
        offset: int = 0
    ) -> ListMemoriesResponse:
        """
        列出记忆
        
        Args:
            org_id: 组织 ID
            project_id: 项目 ID
            memory_type: 记忆类型过滤 (episodic/semantic/None)
            limit: 返回数量限制
            offset: 跳过数量
            
        Returns:
            ListMemoriesResponse: 记忆列表响应
        """
        self._ensure_project_exists(org_id, project_id)
        
        all_memories: List[MemoryItem] = []
        types = [memory_type] if memory_type else ["episodic", "semantic"]
        
        for mtype in types:
            memory_path = self._get_memory_path(org_id, project_id, mtype)
            if memory_path.exists():
                for file in memory_path.glob("*.json"):
                    try:
                        with open(file, "r", encoding="utf-8") as f:
                            data = json.load(f)
                        
                        all_memories.append(MemoryItem(
                            id=data["id"],
                            content=data["content"],
                            memory_type=mtype,
                            timestamp=data.get("timestamp"),
                            metadata=data.get("metadata", {}),
                        ))
                    except Exception as e:
                        logger.warning(f"Failed to load memory {file}: {e}")
        
        # 按时间排序（如果有的话）
        all_memories.sort(
            key=lambda m: m.timestamp or "",
            reverse=True
        )
        
        total = len(all_memories)
        paginated = all_memories[offset:offset + limit]
        has_more = offset + limit < total
        
        return ListMemoriesResponse(
            memories=paginated,
            total=total,
            has_more=has_more
        )
    
    def get_memory(
        self,
        org_id: str,
        project_id: str,
        memory_id: str,
        memory_type: str
    ) -> Optional[MemoryItem]:
        """
        获取单个记忆
        
        Args:
            org_id: 组织 ID
            project_id: 项目 ID
            memory_id: 记忆 ID
            memory_type: 记忆类型
            
        Returns:
            Optional[MemoryItem]: 记忆项，不存在返回 None
        """
        file_path = self._get_memory_path(
            org_id, project_id, memory_type
        ) / f"{memory_id}.json"
        
        if not file_path.exists():
            return None
        
        with open(file_path, "r", encoding="utf-8") as f:
            data = json.load(f)
        
        return MemoryItem(
            id=data["id"],
            content=data["content"],
            memory_type=memory_type,
            timestamp=data.get("timestamp"),
            metadata=data.get("metadata", {}),
        )
    
    def delete_episodic_memory(
        self,
        org_id: str,
        project_id: str,
        memory_id: str
    ) -> bool:
        """
        删除情景记忆
        
        Args:
            org_id: 组织 ID
            project_id: 项目 ID
            memory_id: 记忆 ID
            
        Returns:
            bool: 是否删除成功
        """
        file_path = self._get_memory_path(
            org_id, project_id, "episodic"
        ) / f"{memory_id}.json"
        
        if not file_path.exists():
            raise FileNotFoundError(
                f"Episodic memory {memory_id} not found in {org_id}/{project_id}"
            )
        
        file_path.unlink()
        logger.debug(f"Deleted episodic memory: {org_id}/{project_id}/{memory_id}")
        return True
    
    def delete_semantic_memory(
        self,
        org_id: str,
        project_id: str,
        memory_id: str
    ) -> bool:
        """
        删除语义记忆
        
        Args:
            org_id: 组织 ID
            project_id: 项目 ID
            memory_id: 记忆 ID
            
        Returns:
            bool: 是否删除成功
        """
        file_path = self._get_memory_path(
            org_id, project_id, "semantic"
        ) / f"{memory_id}.json"
        
        if not file_path.exists():
            raise FileNotFoundError(
                f"Semantic memory {memory_id} not found in {org_id}/{project_id}"
            )
        
        file_path.unlink()
        logger.debug(f"Deleted semantic memory: {org_id}/{project_id}/{memory_id}")
        return True
    
    def get_memory_count(
        self,
        org_id: str,
        project_id: str,
        memory_type: Optional[str] = None
    ) -> int:
        """
        获取记忆数量
        
        Args:
            org_id: 组织 ID
            project_id: 项目 ID
            memory_type: 记忆类型过滤
            
        Returns:
            int: 记忆数量
        """
        count = 0
        types = [memory_type] if memory_type else ["episodic", "semantic"]
        
        for mtype in types:
            memory_path = self._get_memory_path(org_id, project_id, mtype)
            if memory_path.exists():
                count += len(list(memory_path.glob("*.json")))
        
        return count

