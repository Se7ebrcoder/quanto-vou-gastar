import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { ThemeToggle } from './ThemeToggle';

interface PageHeaderProps {
  title: string;
  description?: string;
  action?: ReactNode;
  onBack?: () => void;
}

/** Cabeçalho das telas (título 30/800 + subtítulo), com a troca de tema ao lado da ação. */
export function PageHeader({ title, description, action, onBack }: PageHeaderProps) {
  return (
    <header className="flex items-start justify-between gap-3">
      <div className="flex min-w-0 items-start gap-2">
        {onBack && (
          <button type="button" onClick={onBack} aria-label="Voltar" className="-ml-2 mt-0.5 grid size-11 shrink-0 place-items-center rounded-2xl text-ink-2 hover:bg-surface-2">
            <ArrowLeft size={22} />
          </button>
        )}
        <div className="min-w-0">
          <h1 className="text-[30px] leading-tight font-extrabold tracking-[-0.02em] text-ink">{title}</h1>
          {description && <p className="mt-1 text-sm text-ink-2">{description}</p>}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2 pt-1">
        <ThemeToggle />
        {action}
      </div>
    </header>
  );
}
