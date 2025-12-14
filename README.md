# AutoCoder Memory 快速入门

本指南帮助你在 5 分钟内启动并运行 AutoCoder Memory 服务。

## 前置要求

- Python 3.10.11
- [uv](https://github.com/astral-sh/uv) 包管理器
- 一个 LLM API Key（如 DeepSeek、OpenAI 等）

## 第一步：安装

```bash
# 克隆项目（如果还没有）
cd /path/to/auto-coder.memory

# 安装依赖
uv sync
```

## 第二步：配置模型

创建 `models.json` 文件：

```json
[
  {
    "name": "v3_chat",
    "description": "Auto created By InfiniSynapse",
    "model_name": "deepseek-v3-1-terminus",
    "model_type": "saas/openai",
    "base_url": "https://ark.cn-beijing.volces.com/api/v3",    
    "is_reasoning": true,
    "input_price": 4.0,
    "output_price": 12.0,
    "max_output_tokens": 8096,
    "context_window": 131072,    
    "api_key": "xxxx"    
  }
]
```


## 第三步：启动服务

```bash
# 设置环境变量
export MEMORY_MODEL_FILE=./models.json

# 启动服务
MEMORY_MODEL=v3_chat  uv run autocoder-memory
```

服务启动后，访问 http://localhost:8080/docs 查看 API 文档。

## 启动Web UI

```
cd memory-ui
npm install
npm run dev
```
现在可以访问 http://localhost:3000 查看 Web UI。

## 使用 API

### 创建项目

```bash
curl -X POST http://localhost:8080/api/v2/projects \
  -H "Content-Type: application/json" \
  -d '{
    "org_id": "demo",
    "project_id": "my-memories",
    "description": "我的记忆库"
  }'
```

### 添加记忆

```bash
curl -X POST http://localhost:8080/api/v2/memories/episodic \
  -H "Content-Type: application/json" \
  -d '{
    "org_id": "demo",
    "project_id": "my-memories",
    "memories": [
      {"content": "用户喜欢喝咖啡，特别是拿铁"},
      {"content": "用户的生日是 5 月 20 日"},
      {"content": "用户是一名软件工程师，主要使用 Python"}
    ]
  }'
```

### 搜索记忆

```bash
curl -X POST http://localhost:8080/api/v2/memories/search \
  -H "Content-Type: application/json" \
  -d '{
    "org_id": "demo",
    "project_id": "my-memories",
    "query": "用户的职业是什么？"
  }'
```

## 使用 Python 客户端

```python
import requests

BASE_URL = "http://localhost:8080"

# 创建项目
requests.post(f"{BASE_URL}/api/v2/projects", json={
    "org_id": "demo",
    "project_id": "test",
    "description": "测试项目"
})

# 添加记忆
requests.post(f"{BASE_URL}/api/v2/memories/episodic", json={
    "org_id": "demo",
    "project_id": "test",
    "memories": [
        {"content": "这是一条测试记忆"}
    ]
})

# 搜索
response = requests.post(f"{BASE_URL}/api/v2/memories/search", json={
    "org_id": "demo",
    "project_id": "test",
    "query": "有什么记忆？"
})
print(response.json())
```

## 下一步

- 📖 阅读完整的 [API 参考文档](./docs/api-reference.md)
- 🔧 了解更多 [配置选项](./docs/api-reference.md#配置参考)
- 🚀 探索 [高级用例](./docs/api-reference.md#完整示例)

## 常见问题

### Q: 搜索功能返回 503 错误？

确保已正确配置 `MEMORY_MODEL_FILE` 环境变量，并且 `models.json` 文件存在且格式正确。

### Q: 如何更换模型？

修改 `models.json` 中的配置，或设置 `MEMORY_MODEL` 环境变量为其他模型名称。

### Q: 数据存储在哪里？

默认存储在 `./data` 目录，可以通过 `MEMORY_DATA_ROOT` 环境变量修改。

