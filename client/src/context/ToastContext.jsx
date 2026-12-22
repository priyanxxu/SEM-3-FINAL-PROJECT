import { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X, Award } from 'lucide-react';

const ToastContext = createContext(null);

let toastId = 0;

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    ({ message, title, type = 'info', duration = 4000 }) => {
      const id = ++toastId;
      setToasts((prev) => [...prev.slice(-4), { id, message, title, type }]);
      if (duration > 0) {
        setTimeout(() => dismiss(id), duration);
      }
      return id;
    },
    [dismiss]
  );

  const toast = {
    success: (message, title) => showToast({ message, title, type: 'success' }),
    error: (message, title) => showToast({ message, title, type: 'error', duration: 5000 }),
    info: (message, title) => showToast({ message, title, type: 'info' }),
    achievement: (message, title = 'Badge Unlocked!') =>
      showToast({ message, title, type: 'achievement', duration: 6000 }),
  };

  const icons = {
    success: <CheckCircle2 className="w-5 h-5 text-fm-accent shrink-0" />,
    error: <AlertCircle className="w-5 h-5 text-fm-danger shrink-0" />,
    info: <Info className="w-5 h-5 text-fm-secondary shrink-0" />,
    achievement: <Award className="w-5 h-5 text-amber-400 shrink-0" />,
  };

  const borders = {
    success: 'border-fm-accent/40',
    error: 'border-fm-danger/40',
    info: 'border-fm-secondary/40',
    achievement: 'border-amber-400/50',
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto animate-slide-up flex items-start gap-3 p-3.5 rounded-xl bg-fm-elevated/95 backdrop-blur-md border ${borders[t.type]} shadow-fm-card`}
            role="status"
          >
            {icons[t.type]}
            <div className="flex-1 min-w-0">
              {t.title && <p className="text-xs font-bold text-fm-text">{t.title}</p>}
              <p className="text-sm text-fm-text/90 leading-snug">{t.message}</p>
            </div>
            <button
              onClick={() => dismiss(t.id)}
              className="text-fm-muted hover:text-fm-text transition-colors"
              aria-label="Close notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
};
