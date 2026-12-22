import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Loader2, Mail } from 'lucide-react';
import { BrandLogo } from '../components/common';
import { authService } from '../services/authService';
import { getApiErrorMessage } from '../utils/formatters';

export const ForgotPasswordPage = () => {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const data = await authService.forgotPassword(email.trim());
      setResult(data);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <Link to="/" className="inline-block">
            <BrandLogo size="lg" />
          </Link>
          <h1 className="text-2xl font-extrabold text-fm-text pt-2">Reset your password</h1>
          <p className="text-sm text-fm-muted">
            Enter your account email and we&apos;ll send you a secure reset link.
          </p>
        </div>

        <div className="fm-card p-6 sm:p-8">
          {result ? (
            <div className="space-y-4 text-center">
              <div className="w-12 h-12 rounded-2xl bg-fm-accent/15 text-fm-accent flex items-center justify-center mx-auto">
                <Mail className="w-6 h-6" />
              </div>
              <p className="text-sm text-fm-text font-medium">{result.message}</p>
              {result.devResetPreviewUrl && (
                <div className="p-3 rounded-xl bg-fm-bg border border-fm-secondary/30 text-left space-y-1.5">
                  <p className="text-[11px] font-bold uppercase text-fm-secondary">
                    Dev Mode Preview Link
                  </p>
                  <a
                    href={result.devResetPreviewUrl}
                    className="text-xs text-fm-text hover:text-fm-secondary break-all underline"
                  >
                    {result.devResetPreviewUrl}
                  </a>
                </div>
              )}
              <Link to="/login" className="fm-btn-secondary w-full">
                <ArrowLeft className="w-4 h-4" />
                Back to Sign In
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {error && (
                <div className="p-3 rounded-xl bg-fm-danger/15 border border-fm-danger/35 text-xs text-rose-300">
                  {error}
                </div>
              )}
              <div>
                <label className="fm-label" htmlFor="reset-email">
                  Email Address
                </label>
                <input
                  id="reset-email"
                  type="email"
                  required
                  className="fm-input"
                  placeholder="you@university.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <button type="submit" disabled={submitting} className="fm-btn-primary w-full py-3">
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                Send Reset Link
              </button>
              <Link
                to="/login"
                className="flex items-center justify-center gap-1.5 text-xs font-medium text-fm-muted hover:text-fm-text"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Sign In
              </Link>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
