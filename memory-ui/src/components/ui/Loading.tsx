'use client';

import { cn } from '@/lib/utils';

interface LoadingProps {
  size?: 'sm' | 'md' | 'lg';
  text?: string;
  className?: string;
}

export function Loading({ size = 'md', text, className }: LoadingProps) {
  const sizes = {
    sm: 'w-5 h-5 border-2',
    md: 'w-8 h-8 border-3',
    lg: 'w-12 h-12 border-4',
  };

  return (
    <div className={cn('flex flex-col items-center justify-center gap-3', className)}>
      <div
        className={cn(
          'rounded-full border-[var(--color-border)] border-t-[var(--color-primary)] animate-spin',
          sizes[size]
        )}
      />
      {text && <span className="text-sm text-[var(--color-text-secondary)]">{text}</span>}
    </div>
  );
}

export function PageLoading() {
  return (
    <div className="flex-1 flex items-center justify-center min-h-[400px]">
      <Loading size="lg" text="加载中..." />
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'bg-[var(--color-bg-tertiary)] rounded animate-pulse',
        className
      )}
    />
  );
}

