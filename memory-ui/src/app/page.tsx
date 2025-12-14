'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/layout/Navbar';
import { Button } from '@/components/ui/Button';
import { Loading } from '@/components/ui/Loading';
import { 
  Brain, 
  FolderKanban, 
  Search, 
  Sparkles, 
  ArrowRight,
  Zap,
  Database,
  MessageSquare,
  GitBranch
} from 'lucide-react';
import { api } from '@/lib/api';
import type { MetricsResponse } from '@/lib/types';

export default function HomePage() {
  const [metrics, setMetrics] = useState<MetricsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    const checkConnection = async () => {
      try {
        await api.health();
        setIsConnected(true);
        const metricsData = await api.metrics();
        setMetrics(metricsData);
      } catch {
        setIsConnected(false);
      } finally {
        setLoading(false);
      }
    };
    checkConnection();
  }, []);

  const features = [
    {
      icon: Brain,
      title: '情景记忆',
      description: '记录对话历史、交互事件等时序性信息',
      color: 'from-blue-500 to-cyan-500',
    },
    {
      icon: Database,
      title: '语义记忆',
      description: '存储知识、事实、概念等持久性信息',
      color: 'from-purple-500 to-pink-500',
    },
    {
      icon: Search,
      title: '智能检索',
      description: '基于 RAG 的语义搜索，精准找到相关记忆',
      color: 'from-amber-500 to-orange-500',
    },
    {
      icon: Zap,
      title: '高性能',
      description: '快速索引和检索，支持大规模记忆库',
      color: 'from-emerald-500 to-teal-500',
    },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      
      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden">
          {/* Background decoration */}
          <div className="absolute inset-0 overflow-hidden">
            <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[var(--color-primary)]/10 rounded-full blur-3xl" />
            <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-[var(--color-accent)]/10 rounded-full blur-3xl" />
          </div>

          <div className="relative max-w-7xl mx-auto px-6 py-20">
            <div className="text-center max-w-3xl mx-auto animate-fade-in">
              {/* Status Badge */}
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[var(--color-bg-secondary)] border border-[var(--color-border)] mb-8">
                <span className={`w-2 h-2 rounded-full ${isConnected ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`} />
                <span className="text-sm text-[var(--color-text-secondary)]">
                  {loading ? '检测中...' : isConnected ? '服务已连接' : '服务未连接'}
                </span>
              </div>

              <h1 className="text-5xl md:text-6xl font-bold mb-6">
                <span className="text-[var(--color-text-primary)]">智能</span>
                <span className="bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-accent)] bg-clip-text text-transparent">记忆管理</span>
                <span className="text-[var(--color-text-primary)]">系统</span>
          </h1>
              
              <p className="text-xl text-[var(--color-text-secondary)] mb-10 leading-relaxed">
                基于 AutoCoder RAG 的记忆服务，帮助您构建和管理智能知识库。
                <br />
                支持情景记忆与语义记忆，实现精准的语义检索。
              </p>

              <div className="flex items-center justify-center gap-4">
                <Link href="/projects">
                  <Button size="lg" className="group">
                    <FolderKanban className="w-5 h-5" />
                    开始使用
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </Button>
                </Link>
                <Link href="/search">
                  <Button variant="secondary" size="lg">
                    <Search className="w-5 h-5" />
                    搜索记忆
                  </Button>
                </Link>
              </div>
            </div>

            {/* Stats */}
            {metrics && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mt-20 animate-fade-in delay-200">
                <div className="card p-6 text-center">
                  <div className="text-3xl font-bold text-[var(--color-primary)]">{metrics.projects_count}</div>
                  <div className="text-sm text-[var(--color-text-secondary)] mt-1">项目数量</div>
                </div>
                <div className="card p-6 text-center">
                  <div className="text-3xl font-bold text-[var(--color-accent)]">{metrics.total_memories}</div>
                  <div className="text-sm text-[var(--color-text-secondary)] mt-1">记忆总数</div>
                </div>
                <div className="card p-6 text-center">
                  <div className="text-3xl font-bold text-emerald-400">{Math.floor(metrics.uptime_seconds / 3600)}h</div>
                  <div className="text-sm text-[var(--color-text-secondary)] mt-1">运行时长</div>
                </div>
                <div className="card p-6 text-center">
                  <div className="text-3xl font-bold text-blue-400">{metrics.memory_usage_mb.toFixed(0)} MB</div>
                  <div className="text-sm text-[var(--color-text-secondary)] mt-1">内存使用</div>
                </div>
              </div>
            )}

            {loading && (
              <div className="mt-20">
                <Loading size="md" text="加载服务状态..." />
              </div>
            )}
          </div>
        </section>

        {/* Features Section */}
        <section className="py-20 border-t border-[var(--color-border)]">
          <div className="max-w-7xl mx-auto px-6">
            <div className="text-center mb-16">
              <h2 className="text-3xl font-bold text-[var(--color-text-primary)] mb-4">
                核心功能
              </h2>
              <p className="text-[var(--color-text-secondary)] max-w-2xl mx-auto">
                Memory Hub 提供完整的记忆管理解决方案，让 AI 拥有持久记忆能力
              </p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              {features.map((feature, index) => (
                <div
                  key={feature.title}
                  className="card card-interactive p-6 animate-fade-in"
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${feature.color} flex items-center justify-center mb-4`}>
                    <feature.icon className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-2">
                    {feature.title}
                  </h3>
                  <p className="text-sm text-[var(--color-text-secondary)]">
                    {feature.description}
          </p>
        </div>
              ))}
            </div>
          </div>
        </section>

        {/* Quick Actions */}
        <section className="py-20 border-t border-[var(--color-border)]">
          <div className="max-w-7xl mx-auto px-6">
            <div className="grid md:grid-cols-3 gap-6">
              <Link href="/projects" className="group">
                <div className="card p-8 h-full transition-all group-hover:border-[var(--color-primary)]">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-12 h-12 rounded-xl bg-blue-500/20 flex items-center justify-center">
                      <FolderKanban className="w-6 h-6 text-blue-400" />
                    </div>
                    <h3 className="text-xl font-semibold text-[var(--color-text-primary)]">管理项目</h3>
                  </div>
                  <p className="text-[var(--color-text-secondary)] mb-4">
                    创建和管理您的记忆项目，每个项目作为独立的记忆命名空间。
                  </p>
                  <span className="text-[var(--color-primary)] flex items-center gap-2 text-sm font-medium group-hover:gap-3 transition-all">
                    查看项目 <ArrowRight className="w-4 h-4" />
                  </span>
                </div>
              </Link>

              <Link href="/search" className="group">
                <div className="card p-8 h-full transition-all group-hover:border-[var(--color-primary)]">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-12 h-12 rounded-xl bg-amber-500/20 flex items-center justify-center">
                      <Sparkles className="w-6 h-6 text-amber-400" />
                    </div>
                    <h3 className="text-xl font-semibold text-[var(--color-text-primary)]">智能搜索</h3>
                  </div>
                  <p className="text-[var(--color-text-secondary)] mb-4">
                    使用自然语言查询记忆，AI 会理解您的意图并给出精准答案。
                  </p>
                  <span className="text-[var(--color-primary)] flex items-center gap-2 text-sm font-medium group-hover:gap-3 transition-all">
                    开始搜索 <ArrowRight className="w-4 h-4" />
                  </span>
                </div>
              </Link>

              <div className="card p-8 h-full border-dashed">
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-12 h-12 rounded-xl bg-purple-500/20 flex items-center justify-center">
                    <GitBranch className="w-6 h-6 text-purple-400" />
                  </div>
                  <h3 className="text-xl font-semibold text-[var(--color-text-primary)]">API 集成</h3>
                </div>
                <p className="text-[var(--color-text-secondary)] mb-4">
                  完全兼容 MemMachine API，可无缝集成到现有系统中。
                </p>
                <a 
                  href="http://localhost:8080/docs" 
            target="_blank"
            rel="noopener noreferrer"
                  className="text-[var(--color-primary)] flex items-center gap-2 text-sm font-medium hover:gap-3 transition-all"
                >
                  查看文档 <ArrowRight className="w-4 h-4" />
          </a>
        </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--color-border)] py-8">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Brain className="w-5 h-5 text-[var(--color-primary)]" />
              <span className="text-sm text-[var(--color-text-muted)]">
                Memory Hub - AutoCoder Memory Service
              </span>
            </div>
            <div className="text-sm text-[var(--color-text-muted)]">
              © 2024 AutoCoder
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
