'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/layout/Navbar';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/EmptyState';
import { Loading, Skeleton } from '@/components/ui/Loading';
import { toast } from '@/components/ui/Toaster';
import { 
  FolderKanban, 
  Plus, 
  Search, 
  Trash2, 
  ChevronRight,
  Building2,
  Calendar,
  Brain,
  Database
} from 'lucide-react';
import { api } from '@/lib/api';
import { formatDate, cn } from '@/lib/utils';
import type { Project } from '@/lib/types';

interface OrganizationProjects {
  org_id: string;
  projects: Project[];
}

export default function ProjectsPage() {
  const [organizations, setOrganizations] = useState<OrganizationProjects[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ orgId: string; projectId: string } | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    org_id: '',
    project_id: '',
    description: '',
  });

  const loadProjects = async () => {
    setLoading(true);
    try {
      // 获取 data 目录下的所有组织（通过 metrics 获取）
      // 由于 API 没有列出所有组织的接口，我们需要用户输入组织 ID
      // 这里我们先尝试加载一些常见的组织
      const commonOrgs = ['demo', 'test-org', 'default'];
      const orgProjects: OrganizationProjects[] = [];

      for (const orgId of commonOrgs) {
        try {
          const projects = await api.listProjects(orgId);
          if (projects.length > 0) {
            orgProjects.push({ org_id: orgId, projects });
          }
        } catch {
          // 忽略不存在的组织
        }
      }

      setOrganizations(orgProjects);
    } catch (error) {
      console.error('Failed to load projects:', error);
      toast('加载项目失败', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProjects();
  }, []);

  const handleCreate = async () => {
    if (!formData.org_id || !formData.project_id) {
      toast('请填写组织 ID 和项目 ID', 'error');
      return;
    }

    setCreating(true);
    try {
      await api.createProject({
        org_id: formData.org_id,
        project_id: formData.project_id,
        description: formData.description,
      });
      toast('项目创建成功', 'success');
      setShowCreateModal(false);
      setFormData({ org_id: '', project_id: '', description: '' });
      loadProjects();
    } catch (error) {
      toast(error instanceof Error ? error.message : '创建失败', 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;

    setDeleting(true);
    try {
      await api.deleteProject(deleteTarget.orgId, deleteTarget.projectId);
      toast('项目已删除', 'success');
      setDeleteTarget(null);
      loadProjects();
    } catch (error) {
      toast(error instanceof Error ? error.message : '删除失败', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const filteredOrganizations = organizations.map((org) => ({
    ...org,
    projects: org.projects.filter(
      (p) =>
        p.project_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.description?.toLowerCase().includes(searchTerm.toLowerCase())
    ),
  })).filter((org) => org.projects.length > 0);

  const totalProjects = organizations.reduce((sum, org) => sum + org.projects.length, 0);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto px-6 py-8 w-full">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-[var(--color-text-primary)] mb-2">
              项目管理
            </h1>
            <p className="text-[var(--color-text-secondary)]">
              管理您的记忆项目，每个项目作为独立的记忆命名空间
            </p>
          </div>
          <Button onClick={() => setShowCreateModal(true)}>
            <Plus className="w-4 h-4" />
            新建项目
          </Button>
        </div>

        {/* Search and Stats */}
        <div className="flex items-center gap-4 mb-6">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--color-text-muted)]" />
            <input
              type="text"
              placeholder="搜索项目..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-lg text-sm"
            />
          </div>
          <div className="text-sm text-[var(--color-text-muted)]">
            共 <span className="text-[var(--color-text-primary)] font-medium">{totalProjects}</span> 个项目
          </div>
        </div>

        {/* Content */}
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-32" />
            ))}
          </div>
        ) : filteredOrganizations.length === 0 ? (
          <EmptyState
            icon={<FolderKanban className="w-8 h-8" />}
            title={searchTerm ? '未找到匹配的项目' : '还没有项目'}
            description={searchTerm ? '尝试使用其他关键词搜索' : '创建您的第一个项目开始使用记忆服务'}
            action={
              !searchTerm && (
                <Button onClick={() => setShowCreateModal(true)}>
                  <Plus className="w-4 h-4" />
                  创建项目
                </Button>
              )
            }
          />
        ) : (
          <div className="space-y-8">
            {filteredOrganizations.map((org) => (
              <div key={org.org_id} className="animate-fade-in">
                {/* Organization Header */}
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-8 h-8 rounded-lg bg-[var(--color-bg-tertiary)] flex items-center justify-center">
                    <Building2 className="w-4 h-4 text-[var(--color-text-muted)]" />
                  </div>
                  <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">
                    {org.org_id}
                  </h2>
                  <span className="text-sm text-[var(--color-text-muted)]">
                    ({org.projects.length} 个项目)
                  </span>
                </div>

                {/* Projects Grid */}
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {org.projects.map((project) => (
                    <Link
                      key={`${project.org_id}/${project.project_id}`}
                      href={`/projects/${project.org_id}/${project.project_id}`}
                      className="group"
                    >
                      <div className="card card-interactive p-5 h-full">
                        <div className="flex items-start justify-between mb-3">
                          <div className="w-10 h-10 rounded-xl bg-[var(--color-bg-tertiary)] border border-[var(--color-border)] flex items-center justify-center">
                            <FolderKanban className="w-5 h-5 text-[var(--color-text-primary)]" />
                          </div>
                          <button
                            onClick={(e) => {
                              e.preventDefault();
                              setDeleteTarget({ orgId: project.org_id, projectId: project.project_id });
                            }}
                            className="p-2 rounded-lg text-[var(--color-text-muted)] hover:text-red-400 hover:bg-red-500/10 opacity-0 group-hover:opacity-100 transition-all"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-1">
                          {project.project_id}
                        </h3>
                        <p className="text-sm text-[var(--color-text-secondary)] mb-4 line-clamp-2">
                          {project.description || '暂无描述'}
                        </p>

                        <div className="flex items-center justify-between text-xs text-[var(--color-text-muted)]">
                          <div className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {formatDate(project.created_at)}
                          </div>
                          <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Create Modal */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="创建新项目"
        size="md"
      >
        <div className="space-y-4">
          <Input
            id="org_id"
            label="组织 ID"
            placeholder="例如: my-org"
            value={formData.org_id}
            onChange={(e) => setFormData({ ...formData, org_id: e.target.value })}
          />
          <Input
            id="project_id"
            label="项目 ID"
            placeholder="例如: my-project"
            value={formData.project_id}
            onChange={(e) => setFormData({ ...formData, project_id: e.target.value })}
          />
          <Textarea
            id="description"
            label="项目描述（可选）"
            placeholder="描述这个项目的用途..."
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          />
          <div className="flex justify-end gap-3 pt-4">
            <Button variant="secondary" onClick={() => setShowCreateModal(false)}>
              取消
            </Button>
            <Button onClick={handleCreate} loading={creating}>
              创建项目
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
            确定要删除项目 <span className="text-[var(--color-text-primary)] font-medium">{deleteTarget?.projectId}</span> 吗？
            此操作将删除该项目下的所有记忆数据，且无法恢复。
          </p>
          <div className="flex justify-end gap-3 pt-4">
            <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
              取消
            </Button>
            <Button variant="danger" onClick={handleDelete} loading={deleting}>
              确认删除
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

