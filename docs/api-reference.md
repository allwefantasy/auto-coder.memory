# AutoCoder Memory API 使用手册

## 目录

- [概述](#概述)
- [快速开始](#快速开始)
- [认证](#认证)
- [API 接口](#api-接口)
  - [系统接口](#系统接口)
  - [项目管理](#项目管理)
  - [记忆操作](#记忆操作)
- [数据模型](#数据模型)
- [错误处理](#错误处理)
- [配置参考](#配置参考)

---

## 概述

AutoCoder Memory 是 [MemMachine API](https://docs.memmachine.ai/api-reference/) 的兼容实现，使用 [auto-coder](https://github.com/allwefantasy/auto-coder) RAG 后端进行语义搜索。

### 基本信息

| 项目 | 值 |
|-----|---|
| 基础 URL | `http://localhost:8080` |
| API 版本 | v2 |
| 内容类型 | `application/json` |

### 核心概念

| 概念 | 说明 |
|-----|------|
| **Organization (org_id)** | 组织标识，用于隔离不同租户的数据 |
| **Project (project_id)** | 项目标识，每个项目是一个独立的记忆命名空间 |
| **Episodic Memory** | 情景记忆 - 记录具体的交互事件、对话历史等时序性信息 |
| **Semantic Memory** | 语义记忆 - 提取的知识、事实、概念等持久性信息 |

---

## 快速开始

### 1. 启动服务

```bash
# 配置环境变量
export MEMORY_MODEL=deepseek-chat
export MEMORY_MODEL_FILE=./models.json

# 启动服务
uv run autocoder-memory
```

### 2. 创建项目

```bash
curl -X POST http://localhost:8080/api/v2/projects \
  -H "Content-Type: application/json" \
  -d '{
    "org_id": "my-org",
    "project_id": "my-project",
    "description": "我的第一个项目"
  }'
```

### 3. 添加记忆

```bash
curl -X POST http://localhost:8080/api/v2/memories/episodic \
  -H "Content-Type: application/json" \
  -d '{
    "org_id": "my-org",
    "project_id": "my-project",
    "memories": [
      {"content": "用户喜欢使用 Python 进行开发"}
    ]
  }'
```

### 4. 搜索记忆

```bash
curl -X POST http://localhost:8080/api/v2/memories/search \
  -H "Content-Type: application/json" \
  -d '{
    "org_id": "my-org",
    "project_id": "my-project",
    "query": "用户喜欢什么编程语言？"
  }'
```

---

## 认证

如果配置了 `MEMORY_API_KEY` 环境变量，所有 API 请求（除了 `/health`、`/`、`/docs`）都需要在请求头中包含 Bearer Token：

```bash
curl -X POST http://localhost:8080/api/v2/projects \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer your-api-key" \
  -d '{"org_id": "my-org", "project_id": "my-project"}'
```

---

## API 接口

### 系统接口

#### 健康检查

检查服务是否正常运行。

```
GET /health
```

**响应**

```
HTTP/1.1 200 OK
Content-Type: text/plain

OK
```

---

#### 获取服务指标

获取服务运行指标，包括运行时间、内存使用、项目数量等。

```
GET /metrics
```

**响应**

```json
{
  "uptime_seconds": 3600.5,
  "memory_usage_mb": 256.32,
  "cpu_percent": 2.5,
  "projects_count": 10,
  "total_memories": 1500
}
```

| 字段 | 类型 | 说明 |
|-----|------|------|
| `uptime_seconds` | float | 服务运行时间（秒） |
| `memory_usage_mb` | float | 内存使用量（MB） |
| `cpu_percent` | float | CPU 使用率（%） |
| `projects_count` | int | 项目总数 |
| `total_memories` | int | 记忆总数 |

---

#### 服务信息

获取服务基本信息。

```
GET /
```

**响应**

```json
{
  "service": "autocoder-memory",
  "version": "0.1.0",
  "description": "MemMachine API implementation with auto-coder RAG backend",
  "docs": "/docs",
  "health": "/health",
  "metrics": "/metrics"
}
```

---

### 项目管理

#### 创建项目

创建一个新项目。每个项目作为独立的记忆命名空间。

```
POST /api/v2/projects
```

**请求体**

```json
{
  "org_id": "string",
  "project_id": "string",
  "description": "string",
  "config": {
    "reranker": "string",
    "embedder": "string"
  }
}
```

| 字段 | 类型 | 必填 | 说明 |
|-----|------|-----|------|
| `org_id` | string | ✅ | 组织 ID，不能包含斜杠 |
| `project_id` | string | ✅ | 项目 ID，在组织内唯一，不能包含斜杠 |
| `description` | string | ❌ | 项目描述，默认为空 |
| `config` | object | ❌ | 项目配置 |
| `config.reranker` | string | ❌ | 重排序模型名称 |
| `config.embedder` | string | ❌ | 嵌入模型名称 |

**响应** `201 Created`

```json
{
  "org_id": "my-org",
  "project_id": "my-project",
  "description": "我的项目",
  "config": {
    "reranker": "",
    "embedder": ""
  },
  "created_at": "2024-01-01T00:00:00.000000"
}
```

**错误响应**

| 状态码 | 说明 |
|-------|------|
| `409 Conflict` | 项目已存在 |
| `422 Unprocessable Entity` | ID 格式无效 |

**示例**

```bash
curl -X POST http://localhost:8080/api/v2/projects \
  -H "Content-Type: application/json" \
  -d '{
    "org_id": "acme-corp",
    "project_id": "customer-service",
    "description": "客户服务记忆库"
  }'
```

---

#### 获取项目

获取项目详细信息。

```
POST /api/v2/projects/get
```

**请求体**

```json
{
  "org_id": "string",
  "project_id": "string"
}
```

**响应** `200 OK`

```json
{
  "org_id": "my-org",
  "project_id": "my-project",
  "description": "我的项目",
  "config": {
    "reranker": "",
    "embedder": ""
  },
  "created_at": "2024-01-01T00:00:00.000000"
}
```

**错误响应**

| 状态码 | 说明 |
|-------|------|
| `404 Not Found` | 项目不存在 |

**示例**

```bash
curl -X POST http://localhost:8080/api/v2/projects/get \
  -H "Content-Type: application/json" \
  -d '{"org_id": "my-org", "project_id": "my-project"}'
```

---

#### 列出项目

列出组织下的所有项目。

```
POST /api/v2/projects/list
```

**请求体**

```json
{
  "org_id": "string"
}
```

**响应** `200 OK`

```json
[
  {
    "org_id": "my-org",
    "project_id": "project-1",
    "description": "项目一",
    "config": {"reranker": "", "embedder": ""},
    "created_at": "2024-01-01T00:00:00.000000"
  },
  {
    "org_id": "my-org",
    "project_id": "project-2",
    "description": "项目二",
    "config": {"reranker": "", "embedder": ""},
    "created_at": "2024-01-02T00:00:00.000000"
  }
]
```

**示例**

```bash
curl -X POST http://localhost:8080/api/v2/projects/list \
  -H "Content-Type: application/json" \
  -d '{"org_id": "my-org"}'
```

---

#### 删除项目

删除项目及其所有记忆数据。

```
POST /api/v2/projects/delete
```

**请求体**

```json
{
  "org_id": "string",
  "project_id": "string"
}
```

**响应** `200 OK`

```json
{
  "message": "Project my-org/my-project deleted"
}
```

**错误响应**

| 状态码 | 说明 |
|-------|------|
| `404 Not Found` | 项目不存在 |

**示例**

```bash
curl -X POST http://localhost:8080/api/v2/projects/delete \
  -H "Content-Type: application/json" \
  -d '{"org_id": "my-org", "project_id": "my-project"}'
```

---

#### 获取情景记忆数量

获取项目中情景记忆的数量。

```
POST /api/v2/projects/count
```

**请求体**

```json
{
  "org_id": "string",
  "project_id": "string"
}
```

**响应** `200 OK`

```json
{
  "org_id": "my-org",
  "project_id": "my-project",
  "count": 150
}
```

**示例**

```bash
curl -X POST http://localhost:8080/api/v2/projects/count \
  -H "Content-Type: application/json" \
  -d '{"org_id": "my-org", "project_id": "my-project"}'
```

---

### 记忆操作

#### 添加记忆

添加记忆（自动识别为情景记忆）。

```
POST /api/v2/memories
```

**请求体**

```json
{
  "org_id": "string",
  "project_id": "string",
  "memories": [
    {
      "id": "string",
      "content": "string",
      "timestamp": "string",
      "metadata": {}
    }
  ]
}
```

| 字段 | 类型 | 必填 | 说明 |
|-----|------|-----|------|
| `org_id` | string | ✅ | 组织 ID |
| `project_id` | string | ✅ | 项目 ID |
| `memories` | array | ✅ | 记忆列表 |
| `memories[].id` | string | ❌ | 记忆 ID，不提供则自动生成 UUID |
| `memories[].content` | string | ✅ | 记忆内容 |
| `memories[].timestamp` | string | ❌ | 时间戳，ISO 8601 格式 |
| `memories[].metadata` | object | ❌ | 元数据 |

**响应** `200 OK`

```json
{
  "added_ids": [
    "550e8400-e29b-41d4-a716-446655440000",
    "550e8400-e29b-41d4-a716-446655440001"
  ],
  "count": 2
}
```

**示例**

```bash
curl -X POST http://localhost:8080/api/v2/memories \
  -H "Content-Type: application/json" \
  -d '{
    "org_id": "my-org",
    "project_id": "my-project",
    "memories": [
      {
        "content": "用户询问了关于 Python 异步编程的问题",
        "metadata": {"source": "chat", "session_id": "sess-123"}
      }
    ]
  }'
```

---

#### 添加情景记忆

添加情景记忆（Episodic Memory）。情景记忆用于记录具体的交互事件、对话历史等时序性信息。

```
POST /api/v2/memories/episodic
```

**请求体**

```json
{
  "org_id": "string",
  "project_id": "string",
  "memories": [
    {
      "id": "string",
      "content": "string",
      "timestamp": "string",
      "metadata": {}
    }
  ]
}
```

**响应** `200 OK`

```json
{
  "added_ids": ["550e8400-e29b-41d4-a716-446655440000"],
  "count": 1
}
```

**示例**

```bash
curl -X POST http://localhost:8080/api/v2/memories/episodic \
  -H "Content-Type: application/json" \
  -d '{
    "org_id": "my-org",
    "project_id": "my-project",
    "memories": [
      {
        "content": "2024年1月15日，用户报告了登录页面加载缓慢的问题",
        "metadata": {
          "source": "support_ticket",
          "ticket_id": "TICKET-001",
          "priority": "high"
        }
      },
      {
        "content": "用户确认问题已解决，感谢技术支持",
        "metadata": {
          "source": "support_ticket",
          "ticket_id": "TICKET-001",
          "resolution": "fixed"
        }
      }
    ]
  }'
```

---

#### 添加语义记忆

添加语义记忆（Semantic Memory）。语义记忆用于存储提取的知识、事实、概念等持久性信息。

```
POST /api/v2/memories/semantic
```

**请求体**

```json
{
  "org_id": "string",
  "project_id": "string",
  "memories": [
    {
      "id": "string",
      "content": "string",
      "fact_type": "string",
      "metadata": {}
    }
  ]
}
```

| 字段 | 类型 | 必填 | 说明 |
|-----|------|-----|------|
| `memories[].fact_type` | string | ❌ | 事实类型：`concept`、`relation`、`rule`，默认 `concept` |

**响应** `200 OK`

```json
{
  "added_ids": ["550e8400-e29b-41d4-a716-446655440000"],
  "count": 1
}
```

**示例**

```bash
curl -X POST http://localhost:8080/api/v2/memories/semantic \
  -H "Content-Type: application/json" \
  -d '{
    "org_id": "my-org",
    "project_id": "my-project",
    "memories": [
      {
        "content": "用户偏好：喜欢使用深色主题",
        "fact_type": "concept",
        "metadata": {"confidence": 0.95}
      },
      {
        "content": "用户 A 是 用户 B 的直属经理",
        "fact_type": "relation",
        "metadata": {"source": "org_chart"}
      },
      {
        "content": "当用户连续三次登录失败时，自动锁定账户",
        "fact_type": "rule",
        "metadata": {"policy_id": "SEC-001"}
      }
    ]
  }'
```

---

#### 搜索记忆 ⭐

使用 auto-coder RAG 进行语义搜索。这是核心功能，使用 `LongContextRAG` 对项目中的所有记忆进行智能检索和问答。

```
POST /api/v2/memories/search
```

**请求体**

```json
{
  "org_id": "string",
  "project_id": "string",
  "query": "string",
  "top_k": 10,
  "memory_type": "string",
  "only_contexts": false,
  "stream": false
}
```

| 字段 | 类型 | 必填 | 说明 |
|-----|------|-----|------|
| `org_id` | string | ✅ | 组织 ID |
| `project_id` | string | ✅ | 项目 ID |
| `query` | string | ✅ | 搜索查询 |
| `top_k` | int | ❌ | 返回结果数量，默认 10 |
| `memory_type` | string | ❌ | 过滤记忆类型：`episodic`、`semantic`、`null`（全部） |
| `only_contexts` | bool | ❌ | 仅返回相关文档，不生成答案，默认 `false` |
| `stream` | bool | ❌ | 流式返回，默认 `false` |

**响应** `200 OK`（非流式）

```json
{
  "type": "answer",
  "content": "根据记忆库中的信息，用户喜欢使用 Python 进行开发，特别是 FastAPI 框架...",
  "sources": [
    "/path/to/memory1.json",
    "/path/to/memory2.json"
  ],
  "reasoning": [
    "正在搜索相关文档...",
    "找到 5 个相关文档",
    "开始生成答案..."
  ],
  "usage": {
    "input_tokens": 1500,
    "generated_tokens": 200
  }
}
```

| 字段 | 类型 | 说明 |
|-----|------|------|
| `type` | string | 响应类型：`answer` 或 `contexts` |
| `content` | string | 生成的答案（当 `type=answer`） |
| `contexts` | any | 相关文档（当 `type=contexts`） |
| `sources` | array | 来源文档路径列表 |
| `reasoning` | array | 推理过程信息 |
| `usage.input_tokens` | int | 输入 token 数量 |
| `usage.generated_tokens` | int | 生成 token 数量 |

**响应**（流式，`stream=true`）

使用 Server-Sent Events (SSE) 格式：

```
data: {"chunk": "根据", "meta": {"input_tokens": 0, "generated_tokens": 1}}

data: {"chunk": "记忆库", "meta": {"input_tokens": 0, "generated_tokens": 2}}

data: {"chunk": "...", "meta": {"reasoning_content": "正在生成答案..."}}

data: {"chunk": "", "meta": {"contexts": [...], "type": "final"}}

data: [DONE]
```

**示例 - 基本搜索**

```bash
curl -X POST http://localhost:8080/api/v2/memories/search \
  -H "Content-Type: application/json" \
  -d '{
    "org_id": "my-org",
    "project_id": "my-project",
    "query": "用户有什么技术偏好？"
  }'
```

**示例 - 仅获取上下文**

```bash
curl -X POST http://localhost:8080/api/v2/memories/search \
  -H "Content-Type: application/json" \
  -d '{
    "org_id": "my-org",
    "project_id": "my-project",
    "query": "用户的编程语言偏好",
    "only_contexts": true
  }'
```

**示例 - 流式搜索**

```bash
curl -X POST http://localhost:8080/api/v2/memories/search \
  -H "Content-Type: application/json" \
  -d '{
    "org_id": "my-org",
    "project_id": "my-project",
    "query": "总结用户的所有偏好设置",
    "stream": true
  }'
```

**注意事项**

1. 搜索功能需要配置 `MEMORY_MODEL_FILE` 指向有效的模型配置文件
2. 首次搜索可能需要较长时间来初始化 RAG 索引
3. 流式响应适合长答案生成场景，可以实时显示生成进度

---

#### 列出记忆

列出项目中的记忆。

```
POST /api/v2/memories/list
```

**请求体**

```json
{
  "org_id": "string",
  "project_id": "string",
  "memory_type": "string",
  "limit": 100,
  "offset": 0
}
```

| 字段 | 类型 | 必填 | 说明 |
|-----|------|-----|------|
| `org_id` | string | ✅ | 组织 ID |
| `project_id` | string | ✅ | 项目 ID |
| `memory_type` | string | ❌ | 过滤类型：`episodic`、`semantic`、`null`（全部） |
| `limit` | int | ❌ | 返回数量限制，默认 100 |
| `offset` | int | ❌ | 跳过数量，默认 0 |

**响应** `200 OK`

```json
{
  "memories": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "content": "用户喜欢使用 Python",
      "memory_type": "episodic",
      "timestamp": "2024-01-01T00:00:00.000000",
      "metadata": {"source": "chat"}
    }
  ],
  "total": 150,
  "has_more": true
}
```

**示例 - 分页查询**

```bash
# 第一页
curl -X POST http://localhost:8080/api/v2/memories/list \
  -H "Content-Type: application/json" \
  -d '{
    "org_id": "my-org",
    "project_id": "my-project",
    "limit": 20,
    "offset": 0
  }'

# 第二页
curl -X POST http://localhost:8080/api/v2/memories/list \
  -H "Content-Type: application/json" \
  -d '{
    "org_id": "my-org",
    "project_id": "my-project",
    "limit": 20,
    "offset": 20
  }'
```

**示例 - 按类型过滤**

```bash
curl -X POST http://localhost:8080/api/v2/memories/list \
  -H "Content-Type: application/json" \
  -d '{
    "org_id": "my-org",
    "project_id": "my-project",
    "memory_type": "semantic"
  }'
```

---

#### 删除情景记忆

删除指定的情景记忆。

```
POST /api/v2/memories/episodic/delete
```

**请求体**

```json
{
  "org_id": "string",
  "project_id": "string",
  "memory_id": "string"
}
```

**响应** `200 OK`

```json
{
  "message": "Episodic memory 550e8400-e29b-41d4-a716-446655440000 deleted"
}
```

**错误响应**

| 状态码 | 说明 |
|-------|------|
| `404 Not Found` | 记忆不存在 |

**示例**

```bash
curl -X POST http://localhost:8080/api/v2/memories/episodic/delete \
  -H "Content-Type: application/json" \
  -d '{
    "org_id": "my-org",
    "project_id": "my-project",
    "memory_id": "550e8400-e29b-41d4-a716-446655440000"
  }'
```

---

#### 删除语义记忆

删除指定的语义记忆。

```
POST /api/v2/memories/semantic/delete
```

**请求体**

```json
{
  "org_id": "string",
  "project_id": "string",
  "memory_id": "string"
}
```

**响应** `200 OK`

```json
{
  "message": "Semantic memory 550e8400-e29b-41d4-a716-446655440000 deleted"
}
```

**示例**

```bash
curl -X POST http://localhost:8080/api/v2/memories/semantic/delete \
  -H "Content-Type: application/json" \
  -d '{
    "org_id": "my-org",
    "project_id": "my-project",
    "memory_id": "550e8400-e29b-41d4-a716-446655440000"
  }'
```

---

## 数据模型

### ProjectConfig

```json
{
  "reranker": "string",
  "embedder": "string"
}
```

### EpisodicMemory

```json
{
  "id": "string (uuid)",
  "content": "string",
  "timestamp": "string (ISO 8601)",
  "metadata": {
    "key": "value"
  }
}
```

### SemanticMemory

```json
{
  "id": "string (uuid)",
  "content": "string",
  "fact_type": "concept | relation | rule",
  "metadata": {
    "key": "value"
  }
}
```

### MemoryItem

```json
{
  "id": "string",
  "content": "string",
  "memory_type": "episodic | semantic",
  "timestamp": "string | null",
  "metadata": {}
}
```

---

## 错误处理

所有 API 错误返回统一格式：

```json
{
  "detail": "错误描述信息"
}
```

### HTTP 状态码

| 状态码 | 说明 |
|-------|------|
| `200 OK` | 请求成功 |
| `201 Created` | 资源创建成功 |
| `400 Bad Request` | 请求参数错误 |
| `401 Unauthorized` | 未授权（API Key 无效） |
| `404 Not Found` | 资源不存在 |
| `409 Conflict` | 资源冲突（如项目已存在） |
| `422 Unprocessable Entity` | 请求体验证失败 |
| `500 Internal Server Error` | 服务器内部错误 |
| `503 Service Unavailable` | 服务不可用（如 RAG 服务未配置） |

---

## 配置参考

### 环境变量

| 变量名 | 默认值 | 说明 |
|-------|-------|------|
| `MEMORY_HOST` | `0.0.0.0` | 服务监听地址 |
| `MEMORY_PORT` | `8080` | 服务端口 |
| `MEMORY_DATA_ROOT` | `./data` | 数据存储根目录 |
| `MEMORY_LOG_LEVEL` | `info` | 日志级别 |
| `MEMORY_MODEL` | `deepseek-chat` | 主模型名称 |
| `MEMORY_MODEL_FILE` | - | models.json 配置文件路径 |
| `MEMORY_EMB_MODEL` | - | 嵌入模型名称 |
| `MEMORY_RECALL_MODEL` | - | 召回模型名称 |
| `MEMORY_CHUNK_MODEL` | - | 分块模型名称 |
| `MEMORY_QA_MODEL` | - | 问答模型名称 |
| `MEMORY_RAG_CONTEXT_WINDOW_LIMIT` | `120000` | 上下文窗口限制 |
| `MEMORY_FULL_TEXT_RATIO` | `0.7` | 全文区占比 |
| `MEMORY_SEGMENT_RATIO` | `0.2` | 分段区占比 |
| `MEMORY_ENABLE_HYBRID_INDEX` | `false` | 启用混合索引 |
| `MEMORY_API_KEY` | - | API 访问密钥 |

### models.json 格式

```json
{
  "models": [
    {
      "name": "deepseek-chat",
      "model_type": "saas/openai",
      "base_url": "https://api.deepseek.com/v1",
      "api_key": "your-api-key",
      "model_name": "deepseek-chat",
      "is_reasoning": false,
      "max_output_tokens": 8096
    }
  ]
}
```

---

## 完整示例

### 构建客户服务记忆系统

```bash
# 1. 创建项目
curl -X POST http://localhost:8080/api/v2/projects \
  -H "Content-Type: application/json" \
  -d '{
    "org_id": "acme",
    "project_id": "customer-service",
    "description": "客户服务记忆库"
  }'

# 2. 添加客户交互记录（情景记忆）
curl -X POST http://localhost:8080/api/v2/memories/episodic \
  -H "Content-Type: application/json" \
  -d '{
    "org_id": "acme",
    "project_id": "customer-service",
    "memories": [
      {
        "content": "客户张三于2024年1月15日咨询产品退换货政策",
        "metadata": {"customer_id": "C001", "channel": "phone"}
      },
      {
        "content": "客户张三表示对退货流程满意，问题已解决",
        "metadata": {"customer_id": "C001", "channel": "phone", "resolution": "resolved"}
      }
    ]
  }'

# 3. 添加业务知识（语义记忆）
curl -X POST http://localhost:8080/api/v2/memories/semantic \
  -H "Content-Type: application/json" \
  -d '{
    "org_id": "acme",
    "project_id": "customer-service",
    "memories": [
      {
        "content": "标准退货政策：购买后30天内可无理由退货",
        "fact_type": "rule",
        "metadata": {"policy_version": "2024-01"}
      },
      {
        "content": "VIP客户享有60天退货期",
        "fact_type": "rule",
        "metadata": {"policy_version": "2024-01"}
      }
    ]
  }'

# 4. 搜索相关信息
curl -X POST http://localhost:8080/api/v2/memories/search \
  -H "Content-Type: application/json" \
  -d '{
    "org_id": "acme",
    "project_id": "customer-service",
    "query": "张三的退货问题是如何解决的？"
  }'

# 5. 查看所有记忆
curl -X POST http://localhost:8080/api/v2/memories/list \
  -H "Content-Type: application/json" \
  -d '{
    "org_id": "acme",
    "project_id": "customer-service"
  }'
```

---

## 更多资源

- **API 交互文档**: http://localhost:8080/docs (Swagger UI)
- **ReDoc 文档**: http://localhost:8080/redoc
- **GitHub 仓库**: https://github.com/allwefantasy/auto-coder
- **MemMachine 官方文档**: https://docs.memmachine.ai/api-reference/

