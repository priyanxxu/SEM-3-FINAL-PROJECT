import { AlertTriangle, Inbox, Loader2, X } from 'lucide-react';
import { getInitials } from '../../utils/formatters';

export const BrandLogo = ({ size = 'md', showTagline = false }) => {
  const dim = size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-11 h-11' : 'w-9 h-9';
  const textSize = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${dim} rounded-xl bg-gradient-to-br from-[#7C5CFC] to-[#38BDF8] flex items-center justify-center shadow-fm-glow shrink-0`}
      >
        <svg viewBox="0 0 24 24" className="w-[58%] h-[58%]" fill="none">
          <circle cx="12" cy="12" r="8.5" stroke="#fff" strokeWidth="2.3" />
          <path d="M12 7.5v4.8l3.2 2.1" stroke="#fff" strokeWidth="2.3" strokeLinecap="round" />
        </svg>
      </div>
      <div className="leading-none">
        <span className={`${textSize} font-extrabold tracking-tight text-fm-text`}>
          Focus<span className="text-fm-secondary">Mate</span>
        </span>
        {showTagline && (
          <p className="text-[11px] text-fm-muted mt-0.5 font-medium">Study Accountability</p>
        )}
      </div>
    </div>
  );
};

export const Avatar = ({ src, name = '', size = 'md', className = '' }) => {
  const dims = {
    xs: 'w-6 h-6 text-[10px]',
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-14 h-14 text-lg',
    xl: 'w-20 h-20 text-2xl',
  };
  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={`${dims[size]} rounded-full object-cover border border-fm-border shrink-0 ${className}`}
      />
    );
  }
  return (
    <div
      className={`${dims[size]} rounded-full bg-gradient-to-br from-fm-primary/80 to-fm-secondary/80 text-white font-bold flex items-center justify-center border border-white/10 shrink-0 ${className}`}
    >
      {getInitials(name)}
    </div>
  );
};

export const StatCard = ({ icon: Icon, label, value, subtext, color = 'primary', trend }) => {
  const palette = {
    primary: 'bg-fm-primary/15 text-fm-primary border-fm-primary/25',
    secondary: 'bg-fm-secondary/15 text-fm-secondary border-fm-secondary/25',
    accent: 'bg-fm-accent/15 text-fm-accent border-fm-accent/25',
    warning: 'bg-amber-500/15 text-amber-400 border-amber-500/25',
  };
  return (
    <div className="fm-card p-5 flex flex-col justify-between gap-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-fm-muted">{label}</p>
          <p className="text-2xl sm:text-3xl font-extrabold text-fm-text mt-1.5 tracking-tight">
            {value}
          </p>
        </div>
        {Icon && (
          <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${palette[color]}`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>
      {(subtext || trend) && (
        <div className="flex items-center justify-between gap-2 text-xs text-fm-muted">
          <span>{subtext}</span>
          {trend && <span className="font-semibold text-fm-accent">{trend}</span>}
        </div>
      )}
    </div>
  );
};

export const ProgressBar = ({ value = 0, color = 'bg-fm-primary', height = 'h-2', className = '' }) => {
  const pct = Math.min(100, Math.max(0, value));
  return (
    <div className={`w-full ${height} rounded-full bg-fm-bg/90 overflow-hidden ${className}`}>
      <div
        className={`h-full ${color} rounded-full transition-all duration-500 ease-out`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
};

export const Badge = ({ children, variant = 'default', className = '' }) => {
  const variants = {
    default: 'bg-fm-elevated text-fm-muted border-fm-border',
    primary: 'bg-fm-primary/15 text-[#B4A0FF] border-fm-primary/30',
    secondary: 'bg-fm-secondary/15 text-fm-secondary border-fm-secondary/30',
    accent: 'bg-fm-accent/15 text-fm-accent border-fm-accent/30',
    warning: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    danger: 'bg-fm-danger/15 text-fm-danger border-fm-danger/30',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${variants[variant]} ${className}`}
    >
      {children}
    </span>
  );
};

export const PageLoader = ({ label = 'Loading FocusMate...' }) => (
  <div className="flex flex-col items-center justify-center min-h-[320px] gap-3 text-fm-muted">
    <Loader2 className="w-8 h-8 animate-spin text-fm-primary" />
    <p className="text-sm font-medium">{label}</p>
  </div>
);

export const EmptyState = ({ icon: Icon = Inbox, title, description, action }) => (
  <div className="fm-card p-10 text-center flex flex-col items-center justify-center gap-3">
    <div className="w-12 h-12 rounded-2xl bg-fm-elevated border border-fm-border flex items-center justify-center text-fm-muted">
      <Icon className="w-6 h-6" />
    </div>
    <h3 className="text-base font-bold text-fm-text">{title}</h3>
    {description && <p className="text-sm text-fm-muted max-w-md">{description}</p>}
    {action && <div className="mt-2">{action}</div>}
  </div>
);

export const ErrorState = ({ message = 'Could not load data.', onRetry }) => (
  <div className="fm-card p-8 text-center flex flex-col items-center gap-3 border-fm-danger/30">
    <div className="w-12 h-12 rounded-2xl bg-fm-danger/15 text-fm-danger flex items-center justify-center">
      <AlertTriangle className="w-6 h-6" />
    </div>
    <p className="text-sm text-fm-text font-medium">{message}</p>
    {onRetry && (
      <button onClick={onRetry} className="fm-btn-secondary text-xs py-2 px-3.5">
        Try Again
      </button>
    )}
  </div>
);

export const Modal = ({ open, onClose, title, subtitle, maxWidth = 'max-w-lg', children }) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div
        className={`w-full ${maxWidth} bg-fm-surface border border-fm-border rounded-2xl shadow-2xl overflow-hidden animate-slide-up max-h-[90vh] flex flex-col`}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-fm-border">
          <div>
            <h2 className="text-lg font-bold text-fm-text">{title}</h2>
            {subtitle && <p className="text-xs text-fm-muted mt-0.5">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-fm-muted hover:text-fm-text hover:bg-white/5 transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
};

export const ConfirmDialog = ({
  open,
  onClose,
  onConfirm,
  title = 'Are you sure?',
  message = 'This action cannot be undone.',
  confirmLabel = 'Confirm',
  danger = true,
  loading = false,
}) => (
  <Modal open={open} onClose={onClose} title={title} maxWidth="max-w-md">
    <p className="text-sm text-fm-muted mb-6 leading-relaxed">{message}</p>
    <div className="flex items-center justify-end gap-3">
      <button onClick={onClose} className="fm-btn-secondary" disabled={loading}>
        Cancel
      </button>
      <button
        onClick={onConfirm}
        className={danger ? 'fm-btn-danger bg-fm-danger text-white hover:bg-red-600' : 'fm-btn-primary'}
        disabled={loading}
      >
        {loading && <Loader2 className="w-4 h-4 animate-spin" />}
        {confirmLabel}
      </button>
    </div>
  </Modal>
);

export const PageHeader = ({ title, subtitle, actions }) => (
  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
    <div>
      <h1 className="text-2xl sm:text-3xl font-extrabold text-fm-text tracking-tight">{title}</h1>
      {subtitle && <p className="text-sm text-fm-muted mt-1">{subtitle}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
  </div>
);
