"""
Memory API 路由
参考 MemMachine API: https://docs.memmachine.ai/api-reference/
"""

import json
from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import StreamingResponse
from starlette.concurrency import iterate_in_threadpool
from typing import List

from ..models.memory import (
    AddMemoriesRequest,
    AddEpisodicMemoriesRequest,
    AddSemanticMemoriesRequest,
    SearchMemoriesRequest,
    SearchMemoriesResponse,
    ListMemoriesRequest,
    ListMemoriesResponse,
    DeleteMemoryRequest,
    AddMemoriesResponse,
)

router = APIRouter()


@router.post("/memories", response_model=AddMemoriesResponse)
async def add_memories(request: AddMemoriesRequest, req: Request):
    """
    Add memories (auto-detect type, defaults to episodic).
    """
    memory_service = req.app.state.memory_service
    
    try:
        added_ids = memory_service.add_episodic_memories(
            org_id=request.org_id,
            project_id=request.project_id,
            memories=request.memories,
        )
        return AddMemoriesResponse(
            added_ids=added_ids,
            count=len(added_ids)
        )
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"添加记忆失败: {str(e)}")


@router.post("/memories/episodic", response_model=AddMemoriesResponse)
async def add_episodic_memories(request: AddEpisodicMemoriesRequest, req: Request):
    """
    Add episodic memories.
    
    Episodic memories record specific interaction events, conversation history, 
    and other temporal information.
    """
    memory_service = req.app.state.memory_service
    
    try:
        added_ids = memory_service.add_episodic_memories(
            org_id=request.org_id,
            project_id=request.project_id,
            memories=request.memories,
        )
        return AddMemoriesResponse(
            added_ids=added_ids,
            count=len(added_ids)
        )
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"添加情景记忆失败: {str(e)}")


@router.post("/memories/semantic", response_model=AddMemoriesResponse)
async def add_semantic_memories(request: AddSemanticMemoriesRequest, req: Request):
    """
    Add semantic memories.
    
    Semantic memories store extracted knowledge, facts, concepts, 
    and other persistent information.
    """
    memory_service = req.app.state.memory_service
    
    try:
        added_ids = memory_service.add_semantic_memories(
            org_id=request.org_id,
            project_id=request.project_id,
            memories=request.memories,
        )
        return AddMemoriesResponse(
            added_ids=added_ids,
            count=len(added_ids)
        )
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"添加语义记忆失败: {str(e)}")


@router.post("/memories/search")
async def search_memories(request: SearchMemoriesRequest, req: Request):
    """
    Search memories using auto-coder RAG.
    
    This endpoint uses LongContextRAG from auto-coder to perform semantic search
    over the project's memories.
    
    Args:
        query: The search query
        only_contexts: If true, only return relevant documents without generating an answer
        stream: If true, stream the response using Server-Sent Events
    """
    rag_service = req.app.state.rag_service
    
    if rag_service is None:
        raise HTTPException(
            status_code=503, 
            detail="RAG service not available. Please configure model settings."
        )
    
    try:
        if request.stream:
            # 流式返回
            # 使用 iterate_in_threadpool 在线程池中运行同步迭代器
            # 这样可以避免阻塞事件循环，实现真正的流式响应
            async def generate():
                try:
                    async for chunk, meta in iterate_in_threadpool(
                        rag_service.search_memories_stream(
                            org_id=request.org_id,
                            project_id=request.project_id,
                            query=request.query,
                        )
                    ):
                        data = json.dumps(
                            {"chunk": chunk, "meta": meta}, 
                            ensure_ascii=False
                        )
                        yield f"data: {data}\n\n"
                    yield "data: [DONE]\n\n"
                except Exception as e:
                    error_data = json.dumps(
                        {"error": str(e)}, 
                        ensure_ascii=False
                    )
                    yield f"data: {error_data}\n\n"
            
            return StreamingResponse(
                generate(),
                media_type="text/event-stream",
                headers={
                    "Cache-Control": "no-cache",
                    "Connection": "keep-alive",
                    "X-Accel-Buffering": "no",
                }
            )
        else:
            # 非流式返回
            result = rag_service.search_memories(
                org_id=request.org_id,
                project_id=request.project_id,
                query=request.query,
                only_contexts=request.only_contexts,
            )
            return SearchMemoriesResponse(**result)
            
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"搜索失败: {str(e)}")


@router.post("/memories/list", response_model=ListMemoriesResponse)
async def list_memories(request: ListMemoriesRequest, req: Request):
    """
    List memories in a project.
    """
    memory_service = req.app.state.memory_service
    
    try:
        return memory_service.list_memories(
            org_id=request.org_id,
            project_id=request.project_id,
            memory_type=request.memory_type,
            limit=request.limit,
            offset=request.offset,
        )
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"列出记忆失败: {str(e)}")


@router.post("/memories/episodic/delete")
async def delete_episodic_memory(request: DeleteMemoryRequest, req: Request):
    """
    Delete an episodic memory.
    """
    memory_service = req.app.state.memory_service
    
    try:
        memory_service.delete_episodic_memory(
            org_id=request.org_id,
            project_id=request.project_id,
            memory_id=request.memory_id,
        )
        return {"message": f"Episodic memory {request.memory_id} deleted"}
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"删除记忆失败: {str(e)}")


@router.post("/memories/semantic/delete")
async def delete_semantic_memory(request: DeleteMemoryRequest, req: Request):
    """
    Delete a semantic memory.
    """
    memory_service = req.app.state.memory_service
    
    try:
        memory_service.delete_semantic_memory(
            org_id=request.org_id,
            project_id=request.project_id,
            memory_id=request.memory_id,
        )
        return {"message": f"Semantic memory {request.memory_id} deleted"}
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"删除记忆失败: {str(e)}")

