"""
Project 相关数据模型
参考 MemMachine API: https://docs.memmachine.ai/api-reference/
"""

from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime


class ProjectConfig(BaseModel):
    """项目配置"""
    reranker: str = Field(
        default="",
        description="The name of the reranker model to use for this project."
    )
    embedder: str = Field(
        default="",
        description="The name of the embedder model to use for this project."
    )


class CreateProjectSpec(BaseModel):
    """创建项目请求"""
    org_id: str = Field(
        ...,
        description="The unique identifier of the organization."
    )
    project_id: str = Field(
        ...,
        description="The identifier of the project."
    )
    description: str = Field(
        default="",
        description="A human-readable description of the project."
    )
    config: Optional[ProjectConfig] = Field(
        default=None,
        description="Configuration settings associated with this project."
    )


class ProjectResponse(BaseModel):
    """项目响应"""
    org_id: str = Field(
        ...,
        description="The unique identifier of the organization this project belongs to."
    )
    project_id: str = Field(
        ...,
        description="The identifier of the project."
    )
    description: str = Field(
        default="",
        description="A human-readable description of the project."
    )
    config: ProjectConfig = Field(
        default_factory=ProjectConfig,
        description="Configuration settings associated with this project."
    )
    created_at: Optional[str] = Field(
        default=None,
        description="The timestamp when the project was created."
    )


class GetProjectRequest(BaseModel):
    """获取项目请求"""
    org_id: str = Field(..., description="The organization ID")
    project_id: str = Field(..., description="The project ID")


class ListProjectsRequest(BaseModel):
    """列出项目请求"""
    org_id: str = Field(..., description="The organization ID")


class DeleteProjectRequest(BaseModel):
    """删除项目请求"""
    org_id: str = Field(..., description="The organization ID")
    project_id: str = Field(..., description="The project ID")


class GetEpisodeCountRequest(BaseModel):
    """获取情景记忆数量请求"""
    org_id: str = Field(..., description="The organization ID")
    project_id: str = Field(..., description="The project ID")


class GetEpisodeCountResponse(BaseModel):
    """获取情景记忆数量响应"""
    org_id: str
    project_id: str
    count: int = Field(..., description="The number of episodic memories")

