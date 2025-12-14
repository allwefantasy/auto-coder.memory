# AutoCoder Memory

[MemMachine API](https://docs.memmachine.ai/api-reference/) 兼容实现，使用 [auto-coder](https://github.com/allwefantasy/auto-coder) RAG 后端进行语义搜索。

## 特性

- **完整的 MemMachine API 兼容**：实现所有 REST 接口
- **基于文件系统的存储**：Project = 目录，Memory = JSON 文件
- **auto-coder RAG 搜索**：使用 LongContextRAG 进行语义搜索
- **流式响应支持**：搜索结果支持 Server-Sent Events 流式返回

## 安装

```bash
# 使用 uv 安装依赖
uv sync

# 或使用 pip
pip install -e .
```

## 快速开始

### 1. 配置模型

创建 `models.json` 配置文件：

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

### 2. 配置环境变量

创建 `.env` 文件：

```bash
MEMORY_HOST=0.0.0.0
MEMORY_PORT=8080
MEMORY_DATA_ROOT=./data
MEMORY_MODEL=deepseek-chat
MEMORY_MODEL_FILE=./models.json
MEMORY_LOG_LEVEL=info
```

### 3. 启动服务

```bash
# 使用 uv 运行
uv run autocoder-memory

# 或直接运行
python -m autocoder_memory.main
```

服务将在 http://localhost:8080 启动。

## API 接口

### 项目管理

| 接口 | 方法 | 路径 | 说明 |
|-----|-----|------|------|
| Create Project | POST | `/api/v2/projects` | 创建项目 |
| Get Project | POST | `/api/v2/projects/get` | 获取项目信息 |
| List Projects | POST | `/api/v2/projects/list` | 列出项目 |
| Delete Project | POST | `/api/v2/projects/delete` | 删除项目 |
| Get Episode Count | POST | `/api/v2/projects/count` | 获取情景记忆数量 |

### 记忆操作

| 接口 | 方法 | 路径 | 说明 |
|-----|-----|------|------|
| Add Memories | POST | `/api/v2/memories` | 添加记忆 |
| Add Episodic Memories | POST | `/api/v2/memories/episodic` | 添加情景记忆 |
| Add Semantic Memories | POST | `/api/v2/memories/semantic` | 添加语义记忆 |
| Search Memories | POST | `/api/v2/memories/search` | 搜索记忆 |
| List Memories | POST | `/api/v2/memories/list` | 列出记忆 |
| Delete Episodic Memory | POST | `/api/v2/memories/episodic/delete` | 删除情景记忆 |
| Delete Semantic Memory | POST | `/api/v2/memories/semantic/delete` | 删除语义记忆 |

### 系统接口

| 接口 | 方法 | 路径 | 说明 |
|-----|-----|------|------|
| Health Check | GET | `/health` | 健康检查 |
| Metrics | GET | `/metrics` | 服务指标 |

## 使用示例

### 创建项目

```bash
curl -X POST http://localhost:8080/api/v2/projects \
  -H "Content-Type: application/json" \
  -d '{
    "org_id": "my-org",
    "project_id": "my-project",
    "description": "My first project"
  }'
```

### 添加记忆

```bash
curl -X POST http://localhost:8080/api/v2/memories/episodic \
  -H "Content-Type: application/json" \
  -d '{
    "org_id": "my-org",
    "project_id": "my-project",
    "memories": [
      {
        "content": "用户喜欢使用 Python 进行开发",
        "metadata": {"source": "conversation"}
      }
    ]
  }'
```

### 搜索记忆

```bash
curl -X POST http://localhost:8080/api/v2/memories/search \
  -H "Content-Type: application/json" \
  -d '{
    "org_id": "my-org",
    "project_id": "my-project",
    "query": "用户喜欢什么编程语言？"
  }'
```

### 流式搜索

```bash
curl -X POST http://localhost:8080/api/v2/memories/search \
  -H "Content-Type: application/json" \
  -d '{
    "org_id": "my-org",
    "project_id": "my-project",
    "query": "用户的偏好是什么？",
    "stream": true
  }'
```

## 数据存储结构

```
data/
└── {org_id}/
    └── {project_id}/
        ├── .meta.json          # 项目元数据
        ├── episodic/           # 情景记忆
        │   ├── {uuid}.json
        │   └── ...
        └── semantic/           # 语义记忆
            ├── {uuid}.json
            └── ...
```

## 配置选项

| 环境变量 | 默认值 | 说明 |
|---------|-------|------|
| `MEMORY_HOST` | `0.0.0.0` | 服务监听地址 |
| `MEMORY_PORT` | `8080` | 服务端口 |
| `MEMORY_DATA_ROOT` | `./data` | 数据存储根目录 |
| `MEMORY_MODEL` | `deepseek-chat` | 主模型名称 |
| `MEMORY_MODEL_FILE` | - | models.json 配置文件路径 |
| `MEMORY_EMB_MODEL` | - | 嵌入模型（启用 hybrid_index 时必填） |
| `MEMORY_RAG_CONTEXT_WINDOW_LIMIT` | `120000` | 上下文窗口限制 |
| `MEMORY_FULL_TEXT_RATIO` | `0.7` | 全文区占比 |
| `MEMORY_SEGMENT_RATIO` | `0.2` | 分段区占比 |
| `MEMORY_ENABLE_HYBRID_INDEX` | `false` | 是否启用混合索引 |
| `MEMORY_API_KEY` | - | API 访问密钥（可选） |

## 开发

```bash
# 安装开发依赖
uv sync --dev

# 运行测试
uv run pytest

# 开发模式运行（自动重载）
MEMORY_RELOAD=true uv run autocoder-memory
```

测试:

```
MEMORY_RELOAD=true MEMORY_MODEL=v3_chat  uv run autocoder-memory

echo "正在搜索..."
curl -s -X POST http://localhost:8080/api/v2/memories/search \
  -H "Content-Type: application/json" \
  -d '{
    "org_id": "test-org",
    "project_id": "search-test",
    "query": "张三会哪些编程语言？"
  }' | python -m json.tool

# 测试另一个查询
echo "查询1: 张三最近在研究什么？"
curl -s -X POST http://localhost:8080/api/v2/memories/search \
  -H "Content-Type: application/json" \
  -d '{
    "org_id": "test-org",
    "project_id": "search-test",
    "query": "张三最近在研究什么技术？"
  }' | python -c "import sys,json; d=json.load(sys.stdin); print('答案:', d.get('content',''))"

echo ""
echo "查询2: 张三的联系方式"
curl -s -X POST http://localhost:8080/api/v2/memories/search \
  -H "Content-Type: application/json" \
  -d '{
    "org_id": "test-org",
    "project_id": "search-test",
    "query": "张三的联系方式是什么？"
  }' | python -c "import sys,json; d=json.load(sys.stdin); print('答案:', d.get('content',''))"  
```

## 许可证

MIT License

