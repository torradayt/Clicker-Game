import React from 'react';
import { Check, AlertTriangle, Info } from 'lucide-react';
import { useBoard } from '../store/boardStore';

export function ToastHost() {
  const toasts = useBoard((s) => s.toasts);
  const dismiss = useBoard((s) => s.dismissToast);
  return (
    <div className="toasts">
      {toasts.map((t) => (
        <div key={t.id} className={`toast ${t.tone}`} onClick={() => dismiss(t.id)}>
          <span className="toast-ico">
            {t.tone === 'success' ? <Check size={13} strokeWidth={3} /> : t.tone === 'warn' ? <AlertTriangle size={13} /> : <Info size={13} />}
          </span>
          {t.message}
        </div>
      ))}
    </div>
  );
}
