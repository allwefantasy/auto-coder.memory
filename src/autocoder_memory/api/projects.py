"""
Project API 路由
参考 MemMachine API: https://docs.memmachine.ai/api-reference/
"""

from fastapi import APIRouter, HTTPException, Request
from typing import List

from ..models.project import (
    CreateProjectSpec,
    ProjectResponse,
    GetProjectRequest,
    ListProjectsRequest,
    DeleteProjectRequest,
    GetEpisodeCountRequest,
    GetEpisodeCountResponse,
)

router = APIRouter()


@router.post("/projects", response_model=ProjectResponse, status_code=201)
async def create_project(request: CreateProjectSpec, req: Request):
    """
    Create a new project.
    
    This endpoint creates a project under the specified organization using the 
    provided identifiers and configuration. Both org_id and project_id follow 
    the rules: no slashes; only letters, numbers, underscores, hyphens, and 
    Unicode characters.
    """
    project_service = req.app.state.project_service
    
    try:
        return project_service.create_project(
            org_id=request.org_id,
            project_id=request.project_id,
            description=request.description,
            config=request.config,
        )
    except FileExistsError as e:
        raise HTTPException(status_code=409, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"创建项目失败: {str(e)}")


@router.post("/projects/get", response_model=ProjectResponse)
async def get_project(request: GetProjectRequest, req: Request):
    """
    Get project information.
    """
    project_service = req.app.state.project_service
    
    try:
        return project_service.get_project(
            org_id=request.org_id,
            project_id=request.project_id,
        )
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取项目失败: {str(e)}")


@router.post("/projects/list", response_model=List[ProjectResponse])
async def list_projects(request: ListProjectsRequest, req: Request):
    """
    List all projects under an organization.
    """
    project_service = req.app.state.project_service
    
    try:
        return project_service.list_projects(org_id=request.org_id)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"列出项目失败: {str(e)}")


@router.post("/projects/delete")
async def delete_project(request: DeleteProjectRequest, req: Request):
    """
    Delete a project.
    """
    project_service = req.app.state.project_service
    
    try:
        project_service.delete_project(
            org_id=request.org_id,
            project_id=request.project_id,
        )
        return {"message": f"Project {request.org_id}/{request.project_id} deleted"}
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"删除项目失败: {str(e)}")


@router.post("/projects/count", response_model=GetEpisodeCountResponse)
async def get_episode_count(request: GetEpisodeCountRequest, req: Request):
    """
    Get the number of episodic memories in a project.
    """
    project_service = req.app.state.project_service
    
    try:
        return project_service.get_episode_count(
            org_id=request.org_id,
            project_id=request.project_id,
        )
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取数量失败: {str(e)}")

