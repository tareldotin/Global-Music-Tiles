import type { ReactNode } from 'react';

interface GlassCardProps {
  children: ReactNode;
  className?: string;
  glow?: 'cyan' | 'magenta' | 'none';
}

export function GlassCard({ children, className = '', glow = 'none' }: GlassCardProps) {
  const glowClass =
    glow === 'cyan'
      ? 'neon-border-cyan'
      : glow === 'magenta'
        ? 'neon-border-magenta'
        : '';

  return <div className={`glass-panel rounded-2xl ${glowClass} ${className}`}>{children}</div>;
}
