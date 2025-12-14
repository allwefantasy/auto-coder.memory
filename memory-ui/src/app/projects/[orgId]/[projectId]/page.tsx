'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Navbar } from '@/components/layout/Navbar';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Textarea';
import { Select } from '@/components/ui/Select';
import { Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/EmptyState';
import { Loading, Skeleton } from '@/components/ui/Loading';
import { toast } from '@/components/ui/Toaster';
import { 
  Plus,
  Trash2,
  Brain,
  Database,
  Clock,
  Tag,
  Sparkles,
  Send,
  RefreshCw,
  ChevronDown,
  BookOpen,
  Lightbulb,
  MessageSquare
} from 'lucide-react';
import { api } from '@/lib/api';
import { formatDate, cn, truncateText } from '@/lib/utils';
import type { Project, MemoryItem, SearchResponse, EpisodicMemory, SemanticMemory } from '@/lib/types';

type MemoryType = 'episodic' | 'semantic';
type FactType = 'concept' | 'relation' | 'rule';

export default function ProjectDetailPage() {
  const params = useParams();
  const router = useRouter();
  const orgId = params.orgId as string;
  const projectId = params.projectId as string;

  // Project state
  const [project, setProject] = useState<Project | null>(null);
  const [projectLoading, setProjectLoading] = useState(true);

  // Memories state
  const [memories, setMemories] = useState<MemoryItem[]>([]);
  const [memoriesLoading, setMemoriesLoading] = useState(true);
  const [totalMemories, setTotalMemories] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [offset, setOffset] = useState(0);
  const [memoryTypeFilter, setMemoryTypeFilter] = useState<string>('all');

  // Add memory modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [addingMemory, setAddingMemory] = useState(false);
  const [newMemory, setNewMemory] = useState({
    type: 'episodic' as MemoryType,
    content: '',
    factType: 'concept' as FactType,
    metadata: '',
  });

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResult, setSearchResult] = useState<SearchResponse | null>(null);
  const [showSearch, setShowSearch] = useState(false);

  // Delete state
  const [deleteTarget, setDeleteTarget] = useState<MemoryItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Load project
  useEffect(() => {
    const loadProject = async () => {
      try {
        const projectData = await api.getProject(orgId, projectId);
        setProject(projectData);
      } catch {
        toast('项目不存在或加载失败', 'error');
        router.push('/projects');
      } finally {
        setProjectLoading(false);
      }
    };
    loadProject();
  }, [orgId, projectId, router]);

  // Load memories
  const loadMemories = useCallback(async (reset = false) => {
    const currentOffset = reset ? 0 : offset;
    if (reset) {
      setMemoriesLoading(true);
    }
    
    try {
      const response = await api.listMemories({
        org_id: orgId,
        project_id: projectId,
        memory_type: memoryTypeFilter === 'all' ? undefined : memoryTypeFilter as 'episodic' | 'semantic',
        limit: 20,
        offset: currentOffset,
      });
      
      if (reset) {
        setMemories(response.memories);
      } else {
        setMemories((prev) => [...prev, ...response.memories]);
      }
      setTotalMemories(response.total);
      setHasMore(response.has_more);
      setOffset(currentOffset + response.memories.length);
    } catch {
      toast('加载记忆失败', 'error');
    } finally {
      setMemoriesLoading(false);
    }
  }, [orgId, projectId, memoryTypeFilter, offset]);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    // 注意：这里刻意不把 loadMemories 放进依赖里，否则会因 offset 改变导致反复 reset 拉取
    loadMemories(true);
  }, [orgId, projectId, memoryTypeFilter]);

  // Add memory
  const handleAddMemory = async () => {
    if (!newMemory.content.trim()) {
      toast('请输入记忆内容', 'error');
      return;
    }

    setAddingMemory(true);
    try {
      let metadata: Record<string, unknown> = {};
      if (newMemory.metadata.trim()) {
        try {
          metadata = JSON.parse(newMemory.metadata);
        } catch {
          toast('元数据必须是有效的 JSON 格式', 'error');
          setAddingMemory(false);
          return;
        }
      }

      if (newMemory.type === 'episodic') {
        const memory: EpisodicMemory = {
          content: newMemory.content,
          metadata,
        };
        await api.addEpisodicMemories(orgId, projectId, [memory]);
      } else {
        const memory: SemanticMemory = {
          content: newMemory.content,
          fact_type: newMemory.factType,
          metadata,
        };
        await api.addSemanticMemories(orgId, projectId, [memory]);
      }

      toast('记忆添加成功', 'success');
      setShowAddModal(false);
      setNewMemory({ type: 'episodic', content: '', factType: 'concept', metadata: '' });
      loadMemories(true);
    } catch (error) {
      toast(error instanceof Error ? error.message : '添加失败', 'error');
    } finally {
      setAddingMemory(false);
    }
  };

  // Delete memory
  const handleDeleteMemory = async () => {
    if (!deleteTarget) return;

    setDeleting(true);
    try {
      if (deleteTarget.memory_type === 'episodic') {
        await api.deleteEpisodicMemory(orgId, projectId, deleteTarget.id);
      } else {
        await api.deleteSemanticMemory(orgId, projectId, deleteTarget.id);
      }
      toast('记忆已删除', 'success');
      setDeleteTarget(null);
      loadMemories(true);
    } catch (error) {
      toast(error instanceof Error ? error.message : '删除失败', 'error');
    } finally {
      setDeleting(false);
    }
  };

  // Search
  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      toast('请输入搜索内容', 'error');
      return;
    }

    setSearching(true);
    setSearchResult(null);
    try {
      const result = await api.search({
        org_id: orgId,
        project_id: projectId,
        query: searchQuery,
      });
      setSearchResult(result);
    } catch (error) {
      toast(error instanceof Error ? error.message : '搜索失败', 'error');
    } finally {
      setSearching(false);
    }
  };

  const memoryTypeOptions = [
    { value: 'all', label: '全部类型' },
    { value: 'episodic', label: '情景记忆' },
    { value: 'semantic', label: '语义记忆' },
  ];

  const factTypeOptions = [
    { value: 'concept', label: '概念 (Concept)' },
    { value: 'relation', label: '关系 (Relation)' },
    { value: 'rule', label: '规则 (Rule)' },
  ];

  if (projectLoading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1 flex items-center justify-center">
          <Loading size="lg" text="加载项目..." />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto px-6 py-8 w-full">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-sm text-[var(--color-text-muted)] mb-6">
          <Link href="/projects" className="text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] transition-colors">
            项目
          </Link>
          <span>/</span>
          <span className="text-[var(--color-text-secondary)]">{orgId}</span>
          <span>/</span>
          <span className="text-[var(--color-text-primary)]">{projectId}</span>
        </div>

        {/* Project Header */}
        <div className="card p-6 mb-8">
          <div className="flex items-start justify-between">
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 rounded-xl bg-[var(--color-bg-tertiary)] border border-[var(--color-border)] flex items-center justify-center">
                <Brain className="w-7 h-7 text-[var(--color-text-primary)]" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-[var(--color-text-primary)] mb-1">
                  {project?.project_id}
                </h1>
                <p className="text-[var(--color-text-secondary)] mb-3">
                  {project?.description || '暂无描述'}
                </p>
                <div className="flex items-center gap-4 text-sm text-[var(--color-text-muted)]">
                  <span className="flex items-center gap-1">
                    <Tag className="w-4 h-4" />
                    {orgId}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    {formatDate(project?.created_at)}
                  </span>
                  <span className="flex items-center gap-1">
                    <Database className="w-4 h-4" />
                    {totalMemories} 条记忆
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="secondary" onClick={() => setShowSearch(!showSearch)}>
                <Sparkles className="w-4 h-4" />
                智能搜索
              </Button>
              <Button onClick={() => setShowAddModal(true)}>
                <Plus className="w-4 h-4" />
                添加记忆
              </Button>
            </div>
          </div>
        </div>

        {/* Search Panel */}
        {showSearch && (
          <div className="card p-6 mb-8 animate-fade-in">
            <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[var(--color-text-primary)]" />
              智能记忆搜索
            </h3>
            <div className="flex gap-3 mb-4">
              <div className="flex-1 relative">
                <MessageSquare className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--color-text-muted)]" />
                <input
                  type="text"
                  placeholder="用自然语言描述您想查找的信息..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                  className="w-full pl-11 pr-4 py-3 rounded-lg text-sm"
                />
              </div>
              <Button onClick={handleSearch} loading={searching}>
                <Send className="w-4 h-4" />
                搜索
              </Button>
            </div>

            {/* Search Result */}
            {searchResult && (
              <div className="mt-6 animate-fade-in">
                <div className="search-highlight">
                  <h4 className="text-sm font-medium text-[var(--color-text-primary)] mb-3 flex items-center gap-2">
                    <Lightbulb className="w-4 h-4" />
                    AI 回答
                  </h4>
                  <div className="prose">
                    {searchResult.content || '未找到相关信息'}
                  </div>
                  {searchResult.sources && searchResult.sources.length > 0 && (
                    <div className="mt-4 pt-4 border-t border-[var(--color-border)]">
                      <span className="text-xs text-[var(--color-text-muted)]">
                        来源: {searchResult.sources.length} 条记忆
                      </span>
                    </div>
                  )}
                  {searchResult.usage && (
                    <div className="mt-2 text-xs text-[var(--color-text-muted)]">
                      消耗 Token: 输入 {searchResult.usage.input_tokens}, 输出 {searchResult.usage.generated_tokens}
                    </div>
                  )}
                </div>
              </div>
            )}

            {searching && (
              <div className="mt-6">
                <Loading size="md" text="正在搜索并生成答案..." />
              </div>
            )}
          </div>
        )}

        {/* Memories Section */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-[var(--color-text-primary)]">
            记忆列表
          </h2>
          <div className="flex items-center gap-3">
            <Select
              value={memoryTypeFilter}
              onChange={(e) => setMemoryTypeFilter(e.target.value)}
              options={memoryTypeOptions}
              className="w-36"
            />
            <Button variant="ghost" onClick={() => loadMemories(true)}>
              <RefreshCw className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Memories List */}
        {memoriesLoading ? (
          <div className="space-y-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-24" />
            ))}
          </div>
        ) : memories.length === 0 ? (
          <EmptyState
            icon={<BookOpen className="w-8 h-8" />}
            title="暂无记忆"
            description="添加您的第一条记忆，开始构建知识库"
            action={
              <Button onClick={() => setShowAddModal(true)}>
                <Plus className="w-4 h-4" />
                添加记忆
              </Button>
            }
          />
        ) : (
          <div className="space-y-3">
            {memories.map((memory, index) => (
              <div
                key={memory.id}
                className="card p-4 group animate-fade-in"
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <div className={cn(
                      'w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0',
                      memory.memory_type === 'episodic' ? 'bg-[var(--color-bg-tertiary)]' : 'bg-[var(--color-bg-tertiary)]'
                    )}>
                      {memory.memory_type === 'episodic' ? (
                        <Brain className="w-5 h-5 text-[var(--color-text-primary)]" />
                      ) : (
                        <Database className="w-5 h-5 text-[var(--color-text-secondary)]" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={cn(
                          'badge',
                          memory.memory_type === 'episodic' ? 'badge-episodic' : 'badge-semantic'
                        )}>
                          {memory.memory_type === 'episodic' ? '情景记忆' : '语义记忆'}
                        </span>
                        {typeof memory.metadata?.fact_type === 'string' && (
                          <span className={cn(
                            'badge',
                            `badge-${memory.metadata.fact_type}`
                          )}>
                            {memory.metadata.fact_type}
                          </span>
                        )}
                      </div>
                      <p className="text-[var(--color-text-primary)] mb-2">
                        {memory.content}
                      </p>
                      <div className="flex items-center gap-4 text-xs text-[var(--color-text-muted)]">
                        <span className="font-mono">{memory.id.slice(0, 8)}...</span>
                        {memory.timestamp && (
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {formatDate(memory.timestamp)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => setDeleteTarget(memory)}
                    className="p-2 rounded-lg text-[var(--color-text-muted)] hover:text-red-400 hover:bg-red-500/10 opacity-0 group-hover:opacity-100 transition-all"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}

            {/* Load More */}
            {hasMore && (
              <div className="flex justify-center pt-4">
                <Button variant="secondary" onClick={() => loadMemories()}>
                  加载更多
                  <ChevronDown className="w-4 h-4" />
                </Button>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Add Memory Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="添加新记忆"
        size="lg"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-[var(--color-text-secondary)] mb-1.5 block">
                记忆类型
              </label>
              <div className="flex gap-2">
                <button
                  onClick={() => setNewMemory({ ...newMemory, type: 'episodic' })}
                  className={cn(
                    'flex-1 px-4 py-3 rounded-lg border flex items-center justify-center gap-2 transition-all',
                    newMemory.type === 'episodic'
                      ? 'border-[var(--color-primary)] bg-[var(--color-bg-tertiary)] text-[var(--color-text-primary)]'
                      : 'border-[var(--color-border)] text-[var(--color-text-muted)] hover:border-[var(--color-border-light)]'
                  )}
                >
                  <Brain className="w-4 h-4" />
                  情景记忆
                </button>
                <button
                  onClick={() => setNewMemory({ ...newMemory, type: 'semantic' })}
                  className={cn(
                    'flex-1 px-4 py-3 rounded-lg border flex items-center justify-center gap-2 transition-all',
                    newMemory.type === 'semantic'
                      ? 'border-[var(--color-primary)] bg-[var(--color-bg-tertiary)] text-[var(--color-text-primary)]'
                      : 'border-[var(--color-border)] text-[var(--color-text-muted)] hover:border-[var(--color-border-light)]'
                  )}
                >
                  <Database className="w-4 h-4" />
                  语义记忆
                </button>
              </div>
            </div>
            {newMemory.type === 'semantic' && (
              <Select
                id="fact_type"
                label="事实类型"
                value={newMemory.factType}
                onChange={(e) => setNewMemory({ ...newMemory, factType: e.target.value as FactType })}
                options={factTypeOptions}
              />
            )}
          </div>

          <Textarea
            id="content"
            label="记忆内容"
            placeholder={
              newMemory.type === 'episodic'
                ? '例如: 用户在 2024 年 1 月询问了关于退货政策的问题...'
                : '例如: 用户偏好使用深色主题...'
            }
            value={newMemory.content}
            onChange={(e) => setNewMemory({ ...newMemory, content: e.target.value })}
            className="min-h-[150px]"
          />

          <Textarea
            id="metadata"
            label="元数据 (可选, JSON 格式)"
            placeholder='{"source": "chat", "priority": "high"}'
            value={newMemory.metadata}
            onChange={(e) => setNewMemory({ ...newMemory, metadata: e.target.value })}
            className="min-h-[80px] font-mono text-sm"
          />

          <div className="flex justify-end gap-3 pt-4">
            <Button variant="secondary" onClick={() => setShowAddModal(false)}>
              取消
            </Button>
            <Button onClick={handleAddMemory} loading={addingMemory}>
              添加记忆
            </Button>
          </div>
        </div>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="确认删除"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-[var(--color-text-secondary)]">
            确定要删除这条记忆吗？此操作无法恢复。
          </p>
          {deleteTarget && (
            <div className="p-3 rounded-lg bg-[var(--color-bg-tertiary)] text-sm text-[var(--color-text-primary)]">
              {truncateText(deleteTarget.content, 150)}
            </div>
          )}
          <div className="flex justify-end gap-3 pt-4">
            <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
              取消
            </Button>
            <Button variant="danger" onClick={handleDeleteMemory} loading={deleting}>
              确认删除
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

