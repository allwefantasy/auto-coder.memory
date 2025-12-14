"""
Memory 相关数据模型
参考 MemMachine API: https://docs.memmachine.ai/api-reference/
"""

from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime


class EpisodicMemory(BaseModel):
    """情景记忆 - 记录具体的交互事件、对话历史等时序性信息"""
    id: Optional[str] = Field(
        default=None,
        description="Unique identifier for the memory"
    )
    content: str = Field(
        ...,
        description="The content of the memory"
    )
    timestamp: Optional[str] = Field(
        default=None,
        description="The timestamp when the memory was created"
    )
    metadata: Dict[str, Any] = Field(
        default_factory=dict,
        description="Additional metadata for the memory"
    )


class SemanticMemory(BaseModel):
    """语义记忆 - 提取的知识、事实、概念等持久性信息"""
    id: Optional[str] = Field(
        default=None,
        description="Unique identifier for the memory"
    )
    content: str = Field(
        ...,
        description="The content of the memory"
    )
    fact_type: str = Field(
        default="concept",
        description="The type of fact: concept, relation, or rule"
    )
    metadata: Dict[str, Any] = Field(
        default_factory=dict,
        description="Additional metadata for the memory"
    )


class MemoryItem(BaseModel):
    """通用记忆项"""
    id: str
    content: str
    memory_type: str = Field(..., description="episodic or semantic")
    timestamp: Optional[str] = None
    metadata: Dict[str, Any] = Field(default_factory=dict)


class AddMemoriesRequest(BaseModel):
    """添加记忆请求 (自动识别类型)"""
    org_id: str = Field(..., description="The organization ID")
    project_id: str = Field(..., description="The project ID")
    memories: List[EpisodicMemory] = Field(
        ...,
        description="List of memories to add"
    )


class AddEpisodicMemoriesRequest(BaseModel):
    """添加情景记忆请求"""
    org_id: str = Field(..., description="The organization ID")
    project_id: str = Field(..., description="The project ID")
    memories: List[EpisodicMemory] = Field(
        ...,
        description="List of episodic memories to add"
    )


class AddSemanticMemoriesRequest(BaseModel):
    """添加语义记忆请求"""
    org_id: str = Field(..., description="The organization ID")
    project_id: str = Field(..., description="The project ID")
    memories: List[SemanticMemory] = Field(
        ...,
        description="List of semantic memories to add"
    )


class SearchMemoriesRequest(BaseModel):
    """搜索记忆请求"""
    org_id: str = Field(..., description="The organization ID")
    project_id: str = Field(..., description="The project ID")
    query: str = Field(..., description="The search query")
    top_k: int = Field(
        default=10,
        description="Maximum number of results to return"
    )
    memory_type: Optional[str] = Field(
        default=None,
        description="Filter by memory type: episodic, semantic, or None for both"
    )
    only_contexts: bool = Field(
        default=False,
        description="If true, only return context documents without generating an answer"
    )
    stream: bool = Field(
        default=False,
        description="If true, stream the response"
    )


class SearchResult(BaseModel):
    """单个搜索结果"""
    content: str
    source: str
    relevance_score: float = 1.0
    memory_type: str = ""
    metadata: Dict[str, Any] = Field(default_factory=dict)


class SearchMemoriesResponse(BaseModel):
    """搜索记忆响应"""
    type: str = Field(..., description="Response type: answer or contexts")
    content: Optional[str] = Field(
        default=None,
        description="The generated answer (when type=answer)"
    )
    contexts: Optional[Any] = Field(
        default=None,
        description="The context documents (when type=contexts)"
    )
    sources: List[str] = Field(
        default_factory=list,
        description="List of source document paths"
    )
    reasoning: List[str] = Field(
        default_factory=list,
        description="Reasoning steps during search"
    )
    usage: Dict[str, int] = Field(
        default_factory=dict,
        description="Token usage statistics"
    )


class ListMemoriesRequest(BaseModel):
    """列出记忆请求"""
    org_id: str = Field(..., description="The organization ID")
    project_id: str = Field(..., description="The project ID")
    memory_type: Optional[str] = Field(
        default=None,
        description="Filter by memory type: episodic, semantic, or None for both"
    )
    limit: int = Field(
        default=100,
        description="Maximum number of memories to return"
    )
    offset: int = Field(
        default=0,
        description="Number of memories to skip"
    )


class ListMemoriesResponse(BaseModel):
    """列出记忆响应"""
    memories: List[MemoryItem] = Field(
        default_factory=list,
        description="List of memories"
    )
    total: int = Field(..., description="Total number of memories")
    has_more: bool = Field(
        default=False,
        description="Whether there are more memories"
    )


class DeleteMemoryRequest(BaseModel):
    """删除记忆请求"""
    org_id: str = Field(..., description="The organization ID")
    project_id: str = Field(..., description="The project ID")
    memory_id: str = Field(..., description="The memory ID to delete")


class AddMemoriesResponse(BaseModel):
    """添加记忆响应"""
    added_ids: List[str] = Field(
        default_factory=list,
        description="List of added memory IDs"
    )
    count: int = Field(..., description="Number of memories added")

