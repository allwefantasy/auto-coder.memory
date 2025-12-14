'use client';

import { useState, useEffect } from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Loading } from '@/components/ui/Loading';
import { EmptyState } from '@/components/ui/EmptyState';
import { toast } from '@/components/ui/Toaster';
import { 
  Search, 
  Sparkles, 
  Send, 
  FileText,
  Lightbulb,
  History,
  X,
  Brain,
  ChevronDown,
  ChevronRight
} from 'lucide-react';
import { api } from '@/lib/api';
import type { Project, SearchResponse } from '@/lib/types';

interface SearchHistoryItem {
  query: string;
  orgId: string;
  projectId: string;
  timestamp: number;
}

export default function SearchPage() {
  // Projects state
  const [projects, setProjects] = useState<Project[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [selectedOrg, setSelectedOrg] = useState('');
  const [selectedProject, setSelectedProject] = useState('');

  // Search state
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [result, setResult] = useState<SearchResponse | null>(null);
  const [streamContent, setStreamContent] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamMeta, setStreamMeta] = useState<{ input_tokens?: number; generated_tokens?: number } | null>(null);
  const [reasoningContent, setReasoningContent] = useState('');
  const [isReasoningExpanded, setIsReasoningExpanded] = useState(false);

  // History
  const [searchHistory, setSearchHistory] = useState<SearchHistoryItem[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  // Load projects
  useEffect(() => {
    const loadProjects = async () => {
      try {
        const commonOrgs = ['demo', 'test-org', 'default'];
        const allProjects: Project[] = [];

        for (const orgId of commonOrgs) {
          try {
            const orgProjects = await api.listProjects(orgId);
            allProjects.push(...orgProjects);
          } catch {
            // Ignore
          }
        }

        setProjects(allProjects);
        if (allProjects.length > 0) {
          setSelectedOrg(allProjects[0].org_id);
          setSelectedProject(allProjects[0].project_id);
        }
      } catch (error) {
        console.error('Failed to load projects:', error);
      } finally {
        setLoadingProjects(false);
      }
    };
    loadProjects();

    // Load history from localStorage
    try {
      const history = localStorage.getItem('search_history');
      if (history) {
        setSearchHistory(JSON.parse(history));
      }
    } catch {
      // Ignore
    }
  }, []);

  // Get unique orgs
  const orgs = [...new Set(projects.map((p) => p.org_id))];
  const orgProjects = projects.filter((p) => p.org_id === selectedOrg);

  // Handle search
  const handleSearch = async (useStream = false) => {
    if (!query.trim()) {
      toast('请输入搜索内容', 'error');
      return;
    }
    if (!selectedOrg || !selectedProject) {
      toast('请选择项目', 'error');
      return;
    }

    setSearching(true);
    setResult(null);
    setStreamContent('');
    setStreamMeta(null);
    setIsStreaming(useStream);
    setReasoningContent('');
    setIsReasoningExpanded(false);

    // Save to history
    const historyItem: SearchHistoryItem = {
      query,
      orgId: selectedOrg,
      projectId: selectedProject,
      timestamp: Date.now(),
    };
    const newHistory = [historyItem, ...searchHistory.filter((h) => h.query !== query)].slice(0, 10);
    setSearchHistory(newHistory);
    localStorage.setItem('search_history', JSON.stringify(newHistory));

    try {
      if (useStream) {
        let content = '';
        await api.searchStream(
          {
            org_id: selectedOrg,
            project_id: selectedProject,
            query,
            stream: true,
          },
          (chunk, meta) => {
            content += chunk;
            setStreamContent(content);
            // 更新 token 统计信息
            if (meta && (meta.input_tokens || meta.generated_tokens)) {
              setStreamMeta({
                input_tokens: meta.input_tokens as number,
                generated_tokens: meta.generated_tokens as number,
              });
            }
            // 收集思考内容
            if (meta && meta.reasoning_content) {
              setReasoningContent(prev => {
                const newContent = meta.reasoning_content as string;
                // 避免重复添加相同的内容
                if (!prev.includes(newContent)) {
                  return prev + newContent;
                }
                return prev;
              });
            }
          },
          () => {
            setSearching(false);
            setIsStreaming(false);
          },
          (error) => {
            toast(error.message, 'error');
            setSearching(false);
            setIsStreaming(false);
          }
        );
      } else {
        const searchResult = await api.search({
          org_id: selectedOrg,
          project_id: selectedProject,
          query,
        });
        setResult(searchResult);
      }
    } catch (error) {
      toast(error instanceof Error ? error.message : '搜索失败', 'error');
    } finally {
      setSearching(false);
    }
  };

  const handleHistoryClick = (item: SearchHistoryItem) => {
    setQuery(item.query);
    setSelectedOrg(item.orgId);
    setSelectedProject(item.projectId);
    setShowHistory(false);
  };

  const clearHistory = () => {
    setSearchHistory([]);
    localStorage.removeItem('search_history');
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-4xl mx-auto px-6 py-12 w-full">
        {/* Header */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-[var(--color-bg-tertiary)] border border-[var(--color-border)] mb-4">
            <Sparkles className="w-8 h-8 text-[var(--color-text-primary)]" />
          </div>
          <h1 className="text-3xl font-bold text-[var(--color-text-primary)] mb-3">
            智能记忆搜索
          </h1>
          <p className="text-[var(--color-text-muted)]">
            使用自然语言查询您的记忆库，AI 会理解您的意图并给出精准答案
          </p>
        </div>

        {/* Search Box */}
        <div className="card p-6 mb-6">
          {/* Project Selection */}
          <div className="grid grid-cols-2 gap-4 mb-4">
            <Select
              label="组织"
              value={selectedOrg}
              onChange={(e) => {
                setSelectedOrg(e.target.value);
                const firstProject = projects.find((p) => p.org_id === e.target.value);
                setSelectedProject(firstProject?.project_id || '');
              }}
              options={orgs.map((org) => ({ value: org, label: org }))}
              disabled={loadingProjects}
            />
            <Select
              label="项目"
              value={selectedProject}
              onChange={(e) => setSelectedProject(e.target.value)}
              options={orgProjects.map((p) => ({ value: p.project_id, label: p.project_id }))}
              disabled={loadingProjects}
            />
          </div>

          {/* Search Input */}
          <div className="relative">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--color-text-muted)]" />
              <input
                type="text"
                placeholder="输入您的问题，例如：用户有什么偏好？"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onFocus={() => setShowHistory(true)}
                onBlur={() => {
                  // 延迟隐藏，以便用户可以点击历史记录项
                  setTimeout(() => setShowHistory(false), 200);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    setShowHistory(false);
                    handleSearch();
                  }
                }}
                className="w-full pl-12 pr-4 py-4 rounded-xl text-base"
              />
              {query && (
                <button
                  onClick={() => setQuery('')}
                  className="absolute right-4 top-1/2 -translate-y-1/2 p-1 text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Search History Dropdown */}
            {showHistory && searchHistory.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-2 glass rounded-xl shadow-xl z-10 animate-fade-in">
                <div className="flex items-center justify-between px-4 py-2 border-b border-[var(--color-border)]">
                  <span className="text-sm text-[var(--color-text-muted)] flex items-center gap-2">
                    <History className="w-4 h-4" />
                    搜索历史
                  </span>
                  <button
                    onClick={clearHistory}
                    className="text-xs text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]"
                  >
                    清除
                  </button>
                </div>
                <div className="py-2">
                  {searchHistory.map((item, index) => (
                    <button
                      key={index}
                      onClick={() => handleHistoryClick(item)}
                      className="w-full px-4 py-2 text-left hover:bg-[var(--color-bg-tertiary)] transition-colors"
                    >
                      <div className="text-sm text-[var(--color-text-primary)]">{item.query}</div>
                      <div className="text-xs text-[var(--color-text-muted)]">
                        {item.orgId}/{item.projectId}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Search Buttons */}
          <div className="flex items-center justify-end gap-3 mt-4">
            <Button variant="secondary" onClick={() => handleSearch(true)} disabled={searching}>
              <FileText className="w-4 h-4" />
              流式响应
            </Button>
            <Button onClick={() => handleSearch(false)} loading={searching}>
              <Send className="w-4 h-4" />
              搜索
            </Button>
          </div>
        </div>

        {/* Search Result */}
        {(result || streamContent || isStreaming) && (
          <div className="card p-6 animate-fade-in">
            <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4 flex items-center gap-2">
              <Lightbulb className="w-5 h-5 text-[var(--color-text-primary)]" />
              AI 回答
              {isStreaming && (
                <span className="text-xs font-normal text-[var(--color-text-muted)] ml-2 flex items-center gap-1">
                  <span className="inline-block w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                  生成中...
                </span>
              )}
            </h3>

            {/* 思考过程折叠框 - 流式开始时立刻显示 */}
            {(isStreaming || reasoningContent) && (
              <div className="mb-4 border border-[var(--color-border)] rounded-lg overflow-hidden">
                <button
                  onClick={() => setIsReasoningExpanded(!isReasoningExpanded)}
                  className="w-full px-4 py-3 flex items-center gap-2 bg-[var(--color-bg-tertiary)] hover:bg-[var(--color-border)] transition-colors text-left"
                >
                  {isReasoningExpanded ? (
                    <ChevronDown className="w-4 h-4 text-[var(--color-text-muted)]" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-[var(--color-text-muted)]" />
                  )}
                  <Brain className="w-4 h-4 text-[var(--color-text-secondary)]" />
                  <span className="text-sm font-medium text-[var(--color-text-secondary)]">
                    思考过程
                  </span>
                  {isStreaming && (
                    <span className="text-xs text-[var(--color-text-muted)] ml-auto flex items-center gap-1">
                      <span className="inline-block w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
                      思考中...
                    </span>
                  )}
                </button>
                {isReasoningExpanded && (
                  <div className="px-4 py-3 bg-[var(--color-bg-secondary)] border-t border-[var(--color-border)]">
                    <div className="text-sm text-[var(--color-text-muted)] whitespace-pre-wrap font-mono leading-relaxed max-h-64 overflow-y-auto">
                      {reasoningContent || (isStreaming ? '等待思考内容...' : '')}
                      {isStreaming && (
                        <span className="inline-block w-1.5 h-4 bg-blue-500 ml-0.5 animate-blink" />
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
            
            {/* 回答内容 - 只在有内容时显示 */}
            {(result?.content || streamContent) && (
              <div className="search-highlight mb-6">
                <div className="prose whitespace-pre-wrap">
                  {result?.content || streamContent}
                  {isStreaming && streamContent && (
                    <span className="inline-block w-2 h-5 bg-[var(--color-primary)] ml-0.5 animate-blink" />
                  )}
                </div>
              </div>
            )}

            {result && (
              <>
                {/* Sources */}
                {result.sources && result.sources.length > 0 && (
                  <div className="mb-4">
                    <h4 className="text-sm font-medium text-[var(--color-text-secondary)] mb-2">
                      引用来源
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {result.sources.map((source, index) => (
                        <span
                          key={index}
                          className="px-3 py-1 text-xs rounded-full bg-[var(--color-bg-tertiary)] text-[var(--color-text-muted)]"
                        >
                          {source.split('/').pop()}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Reasoning */}
                {result.reasoning && result.reasoning.length > 0 && (
                  <div className="mb-4">
                    <h4 className="text-sm font-medium text-[var(--color-text-secondary)] mb-2">
                      推理过程
                    </h4>
                    <div className="space-y-1">
                      {result.reasoning.map((step, index) => (
                        <div
                          key={index}
                          className="text-xs text-[var(--color-text-muted)] flex items-center gap-2"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-primary)]" />
                          {step}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Usage */}
                {result.usage && (
                  <div className="pt-4 border-t border-[var(--color-border)] text-xs text-[var(--color-text-muted)]">
                    Token 消耗: 输入 {result.usage.input_tokens} / 输出 {result.usage.generated_tokens}
                  </div>
                )}
              </>
            )}

            {/* Stream Usage (shown when streaming is complete and no result object) */}
            {!result && !isStreaming && streamMeta && (
              <div className="pt-4 border-t border-[var(--color-border)] text-xs text-[var(--color-text-muted)]">
                Token 消耗: 输入 {streamMeta.input_tokens || 0} / 输出 {streamMeta.generated_tokens || 0}
              </div>
            )}
          </div>
        )}

        {/* Loading State - 只在非流式搜索时显示 */}
        {searching && !isStreaming && !streamContent && (
          <div className="card p-12">
            <Loading size="lg" text="正在搜索并生成答案..." />
          </div>
        )}

        {/* Empty State */}
        {!searching && !result && !streamContent && !isStreaming && (
          <EmptyState
            icon={<Search className="w-8 h-8" />}
            title="开始搜索"
            description="输入您的问题，AI 将在您的记忆库中搜索相关信息并生成答案"
            className="mt-8"
          />
        )}
      </main>
    </div>
  );
}

