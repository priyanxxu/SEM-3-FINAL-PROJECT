import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2, UserPlus } from 'lucide-react';
import { BrandLogo } from '../components/common';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../utils/formatters';

export const RegisterPage = () => {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    username: '',
    email: '',
    password: '',
    major: '',
    institution: '',
  });
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    setSubmitting(true);
    try {
      await register({
        name: form.name.trim(),
        username: form.username.trim().toLowerCase(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        major: form.major.trim(),
        institution: form.institution.trim(),
      });
      toast.success('Account created! Welcome to FocusMate.');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Registration failed. Please check your details.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-lg space-y-6">
        <div className="text-center space-y-2">
          <Link to="/" className="inline-block">
            <BrandLogo size="lg" />
          </Link>
          <h1 className="text-2xl font-extrabold text-fm-text pt-2">Create your account</h1>
          <p className="text-sm text-fm-muted">Join fellow students staying accountable every day.</p>
        </div>

        <form onSubmit={handleSubmit} className="fm-card p-6 sm:p-8 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-fm-danger/15 border border-fm-danger/35 text-xs text-rose-300 font-medium">
              {error}
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="fm-label" htmlFor="name">
                Full Name
              </label>
              <input
                id="name"
                type="text"
                required
                className="fm-input"
                placeholder="Alex Chen"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div>
              <label className="fm-label" htmlFor="username">
                Username
              </label>
              <input
                id="username"
                type="text"
                required
                className="fm-input"
                placeholder="alex_chen"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="fm-label" htmlFor="email">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              className="fm-input"
              placeholder="alex@university.edu"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>

          <div>
            <label className="fm-label" htmlFor="password">
              Password (min 8 chars)
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPw ? 'text' : 'password'}
                required
                minLength={8}
                autoComplete="new-password"
                className="fm-input pr-11"
                placeholder="Create a strong password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
              <button
                type="button"
                onClick={() => setShowPw((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-fm-muted hover:text-fm-text"
                aria-label="Toggle password visibility"
              >
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="fm-label" htmlFor="major">
                Major / Track (optional)
              </label>
              <input
                id="major"
                type="text"
                className="fm-input"
                placeholder="Computer Science"
                value={form.major}
                onChange={(e) => setForm({ ...form, major: e.target.value })}
              />
            </div>
            <div>
              <label className="fm-label" htmlFor="institution">
                College / School (optional)
              </label>
              <input
                id="institution"
                type="text"
                className="fm-input"
                placeholder="State University"
                value={form.institution}
                onChange={(e) => setForm({ ...form, institution: e.target.value })}
              />
            </div>
          </div>

          <button type="submit" disabled={submitting} className="fm-btn-primary w-full py-3 mt-2">
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
            Create Account
          </button>

          <p className="text-center text-xs text-fm-muted pt-1">
            Already have an account?{' '}
            <Link to="/login" className="text-fm-secondary font-semibold hover:underline">
              Sign in
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
};
