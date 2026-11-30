import type { ReactNode } from 'react';

interface Props {
  title?: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  padded?: boolean;
}

export function Card({ title, subtitle, action, children, className = '', padded = true }: Props) {
  return (
    <section className={`card ${className}`}>
      {title || action ? (
        <div className={`flex items-start justify-between gap-3 ${padded ? 'px-5 pt-5' : 'px-5 pt-5'}`}>
          <div>
            {title ? <h2 className="text-[0.95rem] font-bold tracking-tight">{title}</h2> : null}
            {subtitle ? <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>{subtitle}</p> : null}
          </div>
          {action}
        </div>
      ) : null}
      <div className={padded ? 'p-5' : ''}>{children}</div>
    </section>
  );
}
