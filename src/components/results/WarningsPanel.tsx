import type { Warning } from '../../domain/types';

export function WarningsPanel({ warnings }: { warnings: Warning[] }) {
  if (warnings.length === 0) return null;
  return (
    <div className="space-y-1.5">
      {warnings.map((warning, index) => (
        <div key={`${warning.code}-${index}`} className="warning-item" data-severity={warning.severity}>
          {warning.message}
        </div>
      ))}
    </div>
  );
}
