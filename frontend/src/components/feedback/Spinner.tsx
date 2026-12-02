import { clsx } from 'clsx';

export function Spinner({ size = 'md', label }: { size?: 'sm' | 'md' | 'lg'; label?: string }) {
  const dimension = { sm: 'size-4 border-2', md: 'size-6 border-2', lg: 'size-10 border-[3px]' }[size];
  return (
    <span role="status" className="inline-flex items-center gap-2">
      <span className={clsx('animate-spin rounded-full border-current border-t-transparent', dimension)} />
      <span className={label ? 'text-sm text-slate-600' : 'sr-only'}>{label ?? 'Carregando'}</span>
    </span>
  );
}
