'use client';

import { useState, useEffect } from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { toast } from '@/components/ui/Toaster';
import { 
  Settings, 
  Server, 
  Key, 
  Save,
  RefreshCw,
  ExternalLink,
  Info
} from 'lucide-react';

export default function SettingsPage() {
  const [apiUrl, setApiUrl] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    // Load from localStorage
    const savedApiUrl = localStorage.getItem('api_url') || 'http://localhost:8080';
    const savedApiKey = localStorage.getItem('api_key') || '';
    setApiUrl(savedApiUrl);
    setApiKey(savedApiKey);
  }, []);

  const handleSave = () => {
    setSaving(true);
    try {
      localStorage.setItem('api_url', apiUrl);
      localStorage.setItem('api_key', apiKey);
      toast('设置已保存，刷新页面后生效', 'success');
    } catch {
      toast('保存失败', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setApiUrl('http://localhost:8080');
    setApiKey('');
    localStorage.removeItem('api_url');
    localStorage.removeItem('api_key');
    toast('设置已重置', 'info');
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-3xl mx-auto px-6 py-8 w-full">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-[var(--color-text-primary)] mb-2 flex items-center gap-3">
            <Settings className="w-8 h-8 text-[var(--color-text-primary)]" />
            设置
          </h1>
          <p className="text-[var(--color-text-muted)]">
            配置 API 连接和其他选项
          </p>
        </div>

        {/* API Settings */}
        <div className="card p-6 mb-6">
          <h2 className="text-lg font-semibold text-[var(--color-text-primary)] mb-6 flex items-center gap-2">
            <Server className="w-5 h-5" />
            API 配置
          </h2>

          <div className="space-y-6">
            <div>
              <Input
                id="api_url"
                label="API 地址"
                placeholder="http://localhost:8080"
                value={apiUrl}
                onChange={(e) => setApiUrl(e.target.value)}
              />
              <p className="text-xs text-[var(--color-text-muted)] mt-2">
                Memory 服务的 API 地址，默认为 http://localhost:8080
              </p>
            </div>

            <div>
              <Input
                id="api_key"
                label="API 密钥（可选）"
                type="password"
                placeholder="输入 API 密钥"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
              />
              <p className="text-xs text-[var(--color-text-muted)] mt-2">
                如果服务配置了 MEMORY_API_KEY，请在此输入密钥
              </p>
            </div>
          </div>
        </div>

        {/* Info Card */}
        <div className="card p-6 mb-6 bg-[var(--color-bg-tertiary)] border-[var(--color-border-light)]">
          <div className="flex items-start gap-3">
            <Info className="w-5 h-5 text-[var(--color-text-primary)] flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-medium text-[var(--color-text-primary)] mb-2">
                环境变量配置
              </h3>
              <p className="text-sm text-[var(--color-text-secondary)] mb-3">
                您也可以通过环境变量配置 API 连接：
              </p>
              <code className="block p-3 rounded-lg bg-[var(--color-bg-primary)] text-sm font-mono text-[var(--color-text-secondary)]">
                NEXT_PUBLIC_API_URL=http://localhost:8080
                <br />
                NEXT_PUBLIC_API_KEY=your-api-key
              </code>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between">
          <Button variant="ghost" onClick={handleReset}>
            <RefreshCw className="w-4 h-4" />
            重置为默认
          </Button>
          <div className="flex items-center gap-3">
            <a
              href={`${apiUrl}/docs`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Button variant="secondary">
                <ExternalLink className="w-4 h-4" />
                查看 API 文档
              </Button>
            </a>
            <Button onClick={handleSave} loading={saving}>
              <Save className="w-4 h-4" />
              保存设置
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}

