import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { playUiClick } from '../../audio/soundEffects';
import { useSettingsStore } from '../../store/useSettingsStore';

interface NeonButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  children: ReactNode;
}

export function NeonButton({
  variant = 'primary',
  size = 'md',
  className = '',
  onClick,
  children,
  ...props
}: NeonButtonProps) {
  const sfxVolume = useSettingsStore((s) => s.settings.sfxVolume);

  const variantClasses = {
    primary:
      'bg-gradient-to-r from-cyan-400 via-sky-500 to-fuchsia-500 text-slate-950 font-bold shadow-[0_0_24px_rgba(0,240,255,0.35)] hover:brightness-110 active:scale-[0.98]',
    secondary:
      'glass-panel text-cyan-200 border border-cyan-400/40 hover:border-cyan-300 hover:bg-cyan-500/15 active:scale-[0.98]',
    ghost:
      'bg-white/5 text-slate-200 border border-white/10 hover:bg-white/10 hover:border-white/25',
    danger:
      'bg-rose-500/20 text-rose-200 border border-rose-500/45 hover:bg-rose-500/30',
  }[variant];

  const sizeClasses = {
    sm: 'px-3 py-1.5 text-xs rounded-lg',
    md: 'px-4 py-2.5 text-sm rounded-xl',
    lg: 'px-6 py-3.5 text-base rounded-2xl',
  }[size];

  return (
    <button
      type="button"
      onClick={(e) => {
        playUiClick(sfxVolume);
        onClick?.(e);
      }}
      className={`inline-flex items-center justify-center gap-2 transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer ${variantClasses} ${sizeClasses} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
