// 项目相关类型
export interface ProjectConfig {
  reranker: string;
  embedder: string;
}

export interface Project {
  org_id: string;
  project_id: string;
  description: string;
  config: ProjectConfig;
  created_at: string;
}

export interface CreateProjectRequest {
  org_id: string;
  project_id: string;
  description?: string;
  config?: Partial<ProjectConfig>;
}

// 记忆相关类型
export interface EpisodicMemory {
  id?: string;
  content: string;
  timestamp?: string;
  metadata?: Record<string, unknown>;
}

export interface SemanticMemory {
  id?: string;
  content: string;
  fact_type?: 'concept' | 'relation' | 'rule';
  metadata?: Record<string, unknown>;
}

export interface MemoryItem {
  id: string;
  content: string;
  memory_type: 'episodic' | 'semantic';
  timestamp: string | null;
  metadata: Record<string, unknown>;
}

export interface AddMemoriesRequest {
  org_id: string;
  project_id: string;
  memories: (EpisodicMemory | SemanticMemory)[];
}

export interface AddMemoriesResponse {
  added_ids: string[];
  count: number;
}

export interface ListMemoriesRequest {
  org_id: string;
  project_id: string;
  memory_type?: 'episodic' | 'semantic' | null;
  limit?: number;
  offset?: number;
}

export interface ListMemoriesResponse {
  memories: MemoryItem[];
  total: number;
  has_more: boolean;
}

// 搜索相关类型
export interface SearchRequest {
  org_id: string;
  project_id: string;
  query: string;
  top_k?: number;
  memory_type?: 'episodic' | 'semantic' | null;
  only_contexts?: boolean;
  stream?: boolean;
}

export interface SearchResponse {
  type: 'answer' | 'contexts';
  content?: string;
  contexts?: unknown;
  sources: string[];
  reasoning: string[];
  usage: {
    input_tokens: number;
    generated_tokens: number;
  };
}

// 项目计数
export interface ProjectCountResponse {
  org_id: string;
  project_id: string;
  count: number;
}

// 服务指标
export interface MetricsResponse {
  uptime_seconds: number;
  memory_usage_mb: number;
  cpu_percent: number;
  projects_count: number;
  total_memories: number;
}

// API 错误
export interface ApiError {
  detail: string;
}

