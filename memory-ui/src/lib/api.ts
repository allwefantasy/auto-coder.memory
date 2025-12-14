import type {
  Project,
  CreateProjectRequest,
  AddMemoriesRequest,
  AddMemoriesResponse,
  ListMemoriesRequest,
  ListMemoriesResponse,
  SearchRequest,
  SearchResponse,
  ProjectCountResponse,
  MetricsResponse,
  EpisodicMemory,
  SemanticMemory,
} from './types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

class ApiClient {
  private baseUrl: string;
  private apiKey?: string;

  constructor(baseUrl: string = API_BASE_URL) {
    this.baseUrl = baseUrl;
    this.apiKey = process.env.NEXT_PUBLIC_API_KEY;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (this.apiKey) {
      (headers as Record<string, string>)['Authorization'] = `Bearer ${this.apiKey}`;
    }

    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      ...options,
      headers,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: 'Unknown error' }));
      throw new Error(error.detail || `HTTP ${response.status}`);
    }

    return response.json();
  }

  // ============ 系统接口 ============
  
  async health(): Promise<string> {
    const response = await fetch(`${this.baseUrl}/health`);
    return response.text();
  }

  async metrics(): Promise<MetricsResponse> {
    return this.request<MetricsResponse>('/metrics');
  }

  // ============ 项目管理 ============

  async createProject(data: CreateProjectRequest): Promise<Project> {
    return this.request<Project>('/api/v2/projects', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getProject(org_id: string, project_id: string): Promise<Project> {
    return this.request<Project>('/api/v2/projects/get', {
      method: 'POST',
      body: JSON.stringify({ org_id, project_id }),
    });
  }

  async listProjects(org_id: string): Promise<Project[]> {
    return this.request<Project[]>('/api/v2/projects/list', {
      method: 'POST',
      body: JSON.stringify({ org_id }),
    });
  }

  async deleteProject(org_id: string, project_id: string): Promise<{ message: string }> {
    return this.request<{ message: string }>('/api/v2/projects/delete', {
      method: 'POST',
      body: JSON.stringify({ org_id, project_id }),
    });
  }

  async getProjectCount(org_id: string, project_id: string): Promise<ProjectCountResponse> {
    return this.request<ProjectCountResponse>('/api/v2/projects/count', {
      method: 'POST',
      body: JSON.stringify({ org_id, project_id }),
    });
  }

  // ============ 记忆操作 ============

  async addMemories(data: AddMemoriesRequest): Promise<AddMemoriesResponse> {
    return this.request<AddMemoriesResponse>('/api/v2/memories', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async addEpisodicMemories(
    org_id: string,
    project_id: string,
    memories: EpisodicMemory[]
  ): Promise<AddMemoriesResponse> {
    return this.request<AddMemoriesResponse>('/api/v2/memories/episodic', {
      method: 'POST',
      body: JSON.stringify({ org_id, project_id, memories }),
    });
  }

  async addSemanticMemories(
    org_id: string,
    project_id: string,
    memories: SemanticMemory[]
  ): Promise<AddMemoriesResponse> {
    return this.request<AddMemoriesResponse>('/api/v2/memories/semantic', {
      method: 'POST',
      body: JSON.stringify({ org_id, project_id, memories }),
    });
  }

  async listMemories(data: ListMemoriesRequest): Promise<ListMemoriesResponse> {
    return this.request<ListMemoriesResponse>('/api/v2/memories/list', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async deleteEpisodicMemory(
    org_id: string,
    project_id: string,
    memory_id: string
  ): Promise<{ message: string }> {
    return this.request<{ message: string }>('/api/v2/memories/episodic/delete', {
      method: 'POST',
      body: JSON.stringify({ org_id, project_id, memory_id }),
    });
  }

  async deleteSemanticMemory(
    org_id: string,
    project_id: string,
    memory_id: string
  ): Promise<{ message: string }> {
    return this.request<{ message: string }>('/api/v2/memories/semantic/delete', {
      method: 'POST',
      body: JSON.stringify({ org_id, project_id, memory_id }),
    });
  }

  // ============ 搜索 ============

  async search(data: SearchRequest): Promise<SearchResponse> {
    return this.request<SearchResponse>('/api/v2/memories/search', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async searchStream(
    requestData: SearchRequest,
    onChunk: (chunk: string, meta?: Record<string, unknown>) => void,
    onDone: () => void,
    onError: (error: Error) => void
  ): Promise<void> {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };

    if (this.apiKey) {
      (headers as Record<string, string>)['Authorization'] = `Bearer ${this.apiKey}`;
    }

    try {
      const response = await fetch(`${this.baseUrl}/api/v2/memories/search`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ ...requestData, stream: true }),
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({ detail: 'Unknown error' }));
        throw new Error(error.detail || `HTTP ${response.status}`);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('No response body');
      }

      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const jsonStr = line.slice(6);
            if (jsonStr === '[DONE]') {
              onDone();
              return;
            }
            try {
              const parsed = JSON.parse(jsonStr);
              // 处理后端发送的错误信息
              if (parsed.error) {
                onError(new Error(parsed.error));
                return;
              }
              onChunk(parsed.chunk || '', parsed.meta);
            } catch {
              // Ignore parse errors
            }
          }
        }
      }

      onDone();
    } catch (error) {
      onError(error instanceof Error ? error : new Error('Unknown error'));
    }
  }
}

export const api = new ApiClient();
export default api;

