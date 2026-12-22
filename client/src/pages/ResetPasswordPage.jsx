import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { KeyRound, Loader2 } from 'lucide-react';
import { BrandLogo } from '../components/common';
import { authService } from '../services/authService';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../utils/formatters';

export const ResetPasswordPage = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const { persistAuth } = useAuth();
  const toast = useToast();

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const data = await authService.resetPassword(token, password);
      persistAuth(data.token, data.user);
      toast.success('Password reset successfully!');
      navigate('/dashboard', { replace: true });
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
          <h1 className="text-2xl font-extrabold text-fm-text pt-2">Set new password</h1>
        </div>
        <form onSubmit={handleSubmit} className="fm-card p-6 sm:p-8 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-fm-danger/15 border border-fm-danger/35 text-xs text-rose-300">
              {error}
            </div>
          )}
          <div>
            <label className="fm-label" htmlFor="new-pw">
              New Password
            </label>
            <input
              id="new-pw"
              type="password"
              required
              minLength={8}
              className="fm-input"
              placeholder="Minimum 8 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <div>
            <label className="fm-label" htmlFor="confirm-pw">
              Confirm Password
            </label>
            <input
              id="confirm-pw"
              type="password"
              required
              minLength={8}
              className="fm-input"
              placeholder="Re-enter password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
          </div>
          <button type="submit" disabled={submitting} className="fm-btn-primary w-full py-3">
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
            Update Password
          </button>
        </form>
      </div>
    </div>
  );
};
