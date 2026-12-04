import { useEffect } from 'react';
import { Loader2 } from 'lucide-react';

export default function ConfirmDialog({ title, message, confirmLabel = 'Confirm', busy = false, onConfirm, onCancel }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && !busy && onCancel();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [busy, onCancel]);

  return (
    <div className="no-print fixed inset-0 z-[60] flex items-center justify-center bg-velvet-deep/60 p-4 backdrop-blur-sm" role="alertdialog" aria-modal="true" aria-label={title}>
      <div className="w-full max-w-sm animate-slideUp rounded-3xl bg-cream-light p-6 shadow-lift">
        <h2 className="font-display text-xl font-semibold text-velvet">{title}</h2>
        <p className="mt-2 text-sm text-ink/70">{message}</p>
        <div className="mt-6 grid grid-cols-2 gap-3">
          <button className="btn-ghost" onClick={onCancel} disabled={busy}>Cancel</button>
          <button className="btn bg-red-700 text-white hover:bg-red-800" onClick={onConfirm} disabled={busy}>
            {busy ? <Loader2 size={16} className="animate-spin" /> : null} {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
