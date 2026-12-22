import { Link } from 'react-router-dom';
import { Home } from 'lucide-react';
import { BrandLogo } from '../components/common';

export const NotFoundPage = () => (
  <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center space-y-5">
    <BrandLogo size="lg" />
    <p className="font-mono text-7xl font-extrabold fm-gradient-text">404</p>
    <h1 className="text-2xl font-bold text-fm-text">Page not found</h1>
    <p className="text-sm text-fm-muted max-w-md">
      Looks like this study desk doesn&apos;t exist. Head back to FocusMate to keep your momentum going.
    </p>
    <Link to="/dashboard" className="fm-btn-primary">
      <Home className="w-4 h-4" />
      Back to FocusMate
    </Link>
  </div>
);
