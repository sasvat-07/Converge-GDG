import { CheckCircle2, Info, X, XCircle } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ToastContext, type ToastType } from "./toast";

interface Toast {
  id: number;
  message: string;
  type: ToastType;
}

const ICONS = { success: CheckCircle2, error: XCircle, info: Info } as const;
// Errors stay longer: they usually need reading, not just noticing (WCAG 2.2.1).
const DURATION_MS: Record<ToastType, number> = { success: 4000, info: 5000, error: 9000 };

let nextId = 0;

function ToastItem({ toast, onDismiss }: { toast: Toast; onDismiss: (id: number) => void }) {
  const [paused, setPaused] = useState(false);
  const remaining = useRef(DURATION_MS[toast.type]);
  const startedAt = useRef(0);

  useEffect(() => {
    if (paused) return;
    startedAt.current = Date.now();
    const id = setTimeout(() => onDismiss(toast.id), remaining.current);
    return () => {
      clearTimeout(id);
      remaining.current -= Date.now() - startedAt.current;
    };
  }, [paused, toast.id, onDismiss]);

  const Icon = ICONS[toast.type];
  return (
    <div
      className={`toast ${toast.type}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <span className="toast-icon" aria-hidden="true">
        <Icon />
      </span>
      <span className="toast-message">{toast.message}</span>
      <button type="button" className="toast-dismiss" onClick={() => onDismiss(toast.id)} aria-label="Dismiss notification">
        <X size={14} />
      </button>
    </div>
  );
}

/**
 * Toasts pause while hovered or focused. Errors are announced assertively (role="alert"),
 * confirmations politely (role="status").
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const dismiss = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const addToast = useCallback((message: string, type: ToastType = "info") => {
    const id = ++nextId;
    setToasts((t) => [...t.slice(-4), { id, message, type }]);
  }, []);
  const value = useMemo(() => ({ addToast }), [addToast]);

  const errors = toasts.filter((t) => t.type === "error");
  const others = toasts.filter((t) => t.type !== "error");
  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast-container">
        <div role="alert" aria-live="assertive" className="toast-region">
          {errors.map((t) => (
            <ToastItem key={t.id} toast={t} onDismiss={dismiss} />
          ))}
        </div>
        <div role="status" aria-live="polite" className="toast-region">
          {others.map((t) => (
            <ToastItem key={t.id} toast={t} onDismiss={dismiss} />
          ))}
        </div>
      </div>
    </ToastContext.Provider>
  );
}
