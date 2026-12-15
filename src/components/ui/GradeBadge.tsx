import type { Grade } from '../../types/gameplay';

const GRADE_STYLES: Record<Grade, string> = {
  'S+': 'border-amber-300 bg-gradient-to-br from-amber-300/30 to-fuchsia-500/30 text-amber-200 shadow-[0_0_24px_rgba(255,184,0,0.45)]',
  S: 'border-amber-400/70 bg-amber-400/15 text-amber-300',
  A: 'border-cyan-400/70 bg-cyan-400/15 text-cyan-300',
  B: 'border-violet-400/70 bg-violet-400/15 text-violet-200',
  C: 'border-emerald-400/60 bg-emerald-400/15 text-emerald-300',
  D: 'border-rose-400/60 bg-rose-400/15 text-rose-300',
};

export function GradeBadge({ grade, size = 'sm' }: { grade: Grade; size?: 'sm' | 'lg' }) {
  const sizeClass =
    size === 'lg' ? 'h-20 w-20 text-3xl rounded-3xl border-2' : 'px-2 py-0.5 text-xs rounded-md border';
  return (
    <span
      className={`font-display inline-flex items-center justify-center font-extrabold ${GRADE_STYLES[grade]} ${sizeClass}`}
    >
      {grade}
    </span>
  );
}
