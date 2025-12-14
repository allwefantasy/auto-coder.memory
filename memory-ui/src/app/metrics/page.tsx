'use client';

import { useState, useEffect } from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { Loading } from '@/components/ui/Loading';
import { Button } from '@/components/ui/Button';
import { toast } from '@/components/ui/Toaster';
import { 
  Activity, 
  RefreshCw, 
  Server, 
  Cpu, 
  HardDrive, 
  Clock,
  FolderKanban,
  Brain,
  Wifi,
  WifiOff
} from 'lucide-react';
import { api } from '@/lib/api';
import type { MetricsResponse } from '@/lib/types';

export default function MetricsPage() {
  const [metrics, setMetrics] = useState<MetricsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [isConnected, setIsConnected] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const loadMetrics = async () => {
    try {
      await api.health();
      setIsConnected(true);
      const data = await api.metrics();
      setMetrics(data);
      setLastUpdated(new Date());
    } catch {
      setIsConnected(false);
      toast('无法连接到服务', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMetrics();
    const interval = setInterval(loadMetrics, 30000); // Auto refresh every 30s
    return () => clearInterval(interval);
  }, []);

  const formatUptime = (seconds: number) => {
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    
    if (days > 0) return `${days}天 ${hours}小时`;
    if (hours > 0) return `${hours}小时 ${minutes}分钟`;
    return `${minutes}分钟`;
  };

  const metricCards = metrics ? [
    {
      label: '运行时长',
      value: formatUptime(metrics.uptime_seconds),
      icon: Clock,
      color: 'from-emerald-500 to-teal-500',
      bgColor: 'bg-emerald-500/10',
    },
    {
      label: '内存使用',
      value: `${metrics.memory_usage_mb.toFixed(1)} MB`,
      icon: HardDrive,
      color: 'from-blue-500 to-cyan-500',
      bgColor: 'bg-blue-500/10',
    },
    {
      label: 'CPU 使用率',
      value: `${metrics.cpu_percent.toFixed(1)}%`,
      icon: Cpu,
      color: 'from-purple-500 to-pink-500',
      bgColor: 'bg-purple-500/10',
    },
    {
      label: '项目数量',
      value: metrics.projects_count.toString(),
      icon: FolderKanban,
      color: 'from-amber-500 to-orange-500',
      bgColor: 'bg-amber-500/10',
    },
    {
      label: '记忆总数',
      value: metrics.total_memories.toLocaleString(),
      icon: Brain,
      color: 'from-[var(--color-primary)] to-[var(--color-primary-dark)]',
      bgColor: 'bg-[var(--color-primary)]/10',
    },
  ] : [];

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-5xl mx-auto px-6 py-8 w-full">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-[var(--color-text-primary)] mb-2 flex items-center gap-3">
              <Activity className="w-8 h-8 text-[var(--color-primary)]" />
              系统指标
            </h1>
            <p className="text-[var(--color-text-secondary)]">
              监控服务运行状态和资源使用情况
            </p>
          </div>
          <Button variant="secondary" onClick={loadMetrics} disabled={loading}>
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            刷新
          </Button>
        </div>

        {/* Connection Status */}
        <div className="card p-6 mb-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className={`w-12 h-12 rounded-xl ${isConnected ? 'bg-emerald-500/20' : 'bg-red-500/20'} flex items-center justify-center`}>
                {isConnected ? (
                  <Wifi className="w-6 h-6 text-emerald-400" />
                ) : (
                  <WifiOff className="w-6 h-6 text-red-400" />
                )}
              </div>
              <div>
                <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">
                  服务状态
                </h2>
                <p className={isConnected ? 'text-emerald-400' : 'text-red-400'}>
                  {isConnected ? '已连接' : '未连接'}
                </p>
              </div>
            </div>
            <div className="text-right">
              <div className="text-sm text-[var(--color-text-muted)]">API 地址</div>
              <div className="text-sm text-[var(--color-text-secondary)] font-mono">
                {process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080'}
              </div>
            </div>
          </div>
        </div>

        {/* Metrics Grid */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loading size="lg" text="加载指标数据..." />
          </div>
        ) : metrics ? (
          <>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
              {metricCards.map((metric, index) => (
                <div
                  key={metric.label}
                  className="card p-6 animate-fade-in"
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className={`w-12 h-12 rounded-xl ${metric.bgColor} flex items-center justify-center`}>
                      <metric.icon className={`w-6 h-6 bg-gradient-to-br ${metric.color} bg-clip-text`} style={{ color: 'transparent', background: `linear-gradient(135deg, var(--tw-gradient-stops))`, WebkitBackgroundClip: 'text' }} />
                    </div>
                  </div>
                  <div className="text-3xl font-bold text-[var(--color-text-primary)] mb-1">
                    {metric.value}
                  </div>
                  <div className="text-sm text-[var(--color-text-muted)]">
                    {metric.label}
                  </div>
                </div>
              ))}
            </div>

            {/* Last Updated */}
            {lastUpdated && (
              <div className="text-center text-sm text-[var(--color-text-muted)]">
                最后更新: {lastUpdated.toLocaleTimeString('zh-CN')}
                <span className="mx-2">•</span>
                自动刷新间隔: 30 秒
              </div>
            )}
          </>
        ) : (
          <div className="card p-12 text-center">
            <Server className="w-12 h-12 text-[var(--color-text-muted)] mx-auto mb-4" />
            <h3 className="text-lg font-medium text-[var(--color-text-primary)] mb-2">
              无法获取指标数据
            </h3>
            <p className="text-[var(--color-text-secondary)] mb-4">
              请确保 Memory 服务正在运行
            </p>
            <Button onClick={loadMetrics}>
              <RefreshCw className="w-4 h-4" />
              重试
            </Button>
          </div>
        )}
      </main>
    </div>
  );
}

