import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Flame,
  ShieldCheck,
  Timer,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import { BrandLogo } from '../components/common';

const FEATURES = [
  {
    icon: Timer,
    title: 'Server-Verified Pomodoro',
    description:
      'Persistent focus timers that follow you across the app with customizable intervals, auto-transitions, and verified MongoDB session tracking.',
    color: 'from-fm-primary to-[#9F7AEA]',
  },
  {
    icon: Users,
    title: 'Live Virtual Study Rooms',
    description:
      'Join public or private study rooms with real-time participant presence, shared synchronized timers, study status indicators, and instant Socket.IO chat.',
    color: 'from-fm-secondary to-cyan-400',
  },
  {
    icon: Flame,
    title: 'Accountable Study Streaks',
    description:
      'Build lasting habits with strict qualifying session rules, 90-day activity heatmaps, weekly consistency scores, and milestone badges.',
    color: 'from-amber-400 to-orange-500',
  },
  {
    icon: Trophy,
    title: 'Group Study Challenges',
    description:
      'Compete alongside classmates in 7-Day sprints, weekly hour goals, or 100-Pomodoro challenges with live leaderboards and completion rewards.',
    color: 'from-fm-accent to-emerald-400',
  },
  {
    icon: CheckCircle2,
    title: 'Personal Study Planner',
    description:
      'Organize daily and weekly goals, prioritize tasks with deadlines, filter progress, and monitor completion percentages with visual bars.',
    color: 'from-pink-500 to-rose-400',
  },
  {
    icon: BarChart3,
    title: 'Real Productivity Analytics',
    description:
      'Understand your peak study days, subject distribution, daily/monthly trends, and goal completion rates powered by real Recharts visualizations.',
    color: 'from-indigo-400 to-fm-primary',
  },
];

export const LandingPage = () => (
  <div className="min-h-screen flex flex-col">
    {/* Navigation */}
    <header className="sticky top-0 z-30 border-b border-fm-border bg-fm-bg/80 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between">
        <Link to="/">
          <BrandLogo />
        </Link>
        <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-fm-muted">
          <a href="#features" className="hover:text-fm-text transition-colors">
            Features
          </a>
          <a href="#how-it-works" className="hover:text-fm-text transition-colors">
            How It Works
          </a>
          <a href="#security" className="hover:text-fm-text transition-colors">
            Verified Activity
          </a>
        </nav>
        <div className="flex items-center gap-3">
          <Link to="/login" className="fm-btn-ghost text-sm py-2 px-3.5">
            Sign In
          </Link>
          <Link to="/register" className="fm-btn-primary text-sm py-2 px-4">
            Get Started
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </header>

    {/* Hero Section */}
    <section className="relative overflow-hidden py-16 sm:py-24 px-5 sm:px-8">
      <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-7 space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-fm-primary/15 border border-fm-primary/30 text-xs font-semibold text-[#C4B5FD]">
            <Zap className="w-3.5 h-3.5 text-fm-secondary" />
            Built for consistent, collaborative student focus
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold leading-[1.08] tracking-tight text-fm-text">
            Study Together.
            <br />
            <span className="fm-gradient-text">Stay Focused.</span>
            <br />
            Achieve More.
          </h1>

          <p className="text-base sm:text-lg text-fm-muted max-w-xl leading-relaxed">
            FocusMate transforms solo cramming into an accountable community habit — combining
            verified Pomodoro timers, real-time virtual study rooms, daily goals, streaks, and
            actionable analytics.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <Link to="/register" className="fm-btn-primary py-3 px-6 text-base">
              Start Studying Free
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link to="/login" className="fm-btn-secondary py-3 px-6 text-base">
              Open Dashboard
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-3 text-xs text-fm-muted font-medium">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-fm-accent" />
              Real-time Socket.IO Rooms
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-fm-accent" />
              Server-Verified Study Stats
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-fm-accent" />
              100% Free for Students
            </span>
          </div>
        </div>

        {/* Hero Dashboard Preview Card */}
        <div className="lg:col-span-5">
          <div className="relative">
            <div className="absolute -inset-4 bg-gradient-to-tr from-fm-primary/25 via-fm-secondary/15 to-fm-accent/15 blur-2xl rounded-3xl pointer-events-none" />
            <div className="relative fm-card p-6 space-y-5 border-fm-primary/30">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-fm-muted font-medium">CS Study Lounge • Live</p>
                  <h3 className="text-base font-bold text-fm-text">Algorithms Deep Work</h3>
                </div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-fm-accent/15 border border-fm-accent/30 text-xs font-semibold text-fm-accent">
                  <span className="w-2 h-2 rounded-full bg-fm-accent animate-pulse" />
                  14 Focusing
                </span>
              </div>

              <div className="p-6 rounded-2xl bg-fm-bg/90 border border-fm-border text-center">
                <p className="text-[11px] uppercase tracking-widest text-fm-secondary font-semibold">
                  Shared Pomodoro • Cycle 2/4
                </p>
                <p className="font-mono text-5xl font-bold text-fm-text my-3 tracking-wider">
                  24:18
                </p>
                <div className="w-full h-2 rounded-full bg-fm-surface overflow-hidden">
                  <div className="w-[68%] h-full bg-gradient-to-r from-fm-primary to-fm-secondary rounded-full" />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3 rounded-xl bg-fm-elevated/80 border border-fm-border">
                  <p className="text-lg font-extrabold text-fm-text">3h 40m</p>
                  <p className="text-[11px] text-fm-muted">Today</p>
                </div>
                <div className="p-3 rounded-xl bg-fm-elevated/80 border border-fm-border">
                  <p className="text-lg font-extrabold text-amber-400">12d</p>
                  <p className="text-[11px] text-fm-muted">Streak</p>
                </div>
                <div className="p-3 rounded-xl bg-fm-elevated/80 border border-fm-border">
                  <p className="text-lg font-extrabold text-fm-accent">92%</p>
                  <p className="text-[11px] text-fm-muted">Weekly Goal</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    {/* Features Grid */}
    <section id="features" className="py-16 sm:py-20 px-5 sm:px-8 border-t border-fm-border/70">
      <div className="max-w-7xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="text-xs font-bold uppercase tracking-widest text-fm-secondary mb-2">
            Platform Features
          </p>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-fm-text tracking-tight">
            Everything you need to build unstoppable study habits
          </h2>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {FEATURES.map(({ icon: Icon, title, description, color }) => (
            <div key={title} className="fm-card-hover p-6 flex flex-col gap-4">
              <div
                className={`w-11 h-11 rounded-xl bg-gradient-to-br ${color} flex items-center justify-center text-white shadow-lg`}
              >
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-fm-text">{title}</h3>
                <p className="text-sm text-fm-muted mt-2 leading-relaxed">{description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>

    {/* How It Works */}
    <section id="how-it-works" className="py-16 px-5 sm:px-8 border-t border-fm-border/70">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-12">
          <p className="text-xs font-bold uppercase tracking-widest text-fm-primary mb-2">
            Simple Workflow
          </p>
          <h2 className="text-3xl font-extrabold text-fm-text">How FocusMate keeps you accountable</h2>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {[
            {
              step: '01',
              title: 'Set Goals & Join a Room',
              desc: 'Pick your subjects, add daily tasks, and step into a live room matching what you are studying.',
            },
            {
              step: '02',
              title: 'Run Verified Focus Blocks',
              desc: 'Launch the Pomodoro timer. Sessions of 15+ verified minutes automatically qualify for streaks and challenges.',
            },
            {
              step: '03',
              title: 'Climb Streaks & Analytics',
              desc: 'Watch your weekly trends, subject breakdown, achievement badges, and community leaderboard update live.',
            },
          ].map((item) => (
            <div key={item.step} className="fm-card p-6 relative overflow-hidden">
              <span className="font-mono text-4xl font-extrabold text-fm-primary/20">
                {item.step}
              </span>
              <h3 className="text-base font-bold text-fm-text mt-2">{item.title}</h3>
              <p className="text-sm text-fm-muted mt-2 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>

    {/* Security / Trust Banner */}
    <section id="security" className="py-14 px-5 sm:px-8">
      <div className="max-w-5xl mx-auto fm-card p-8 sm:p-10 bg-gradient-to-r from-fm-primary/15 via-fm-surface to-fm-secondary/10 border-fm-primary/30 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-fm-accent/15 border border-fm-accent/30 text-fm-accent flex items-center justify-center shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-fm-text">Fair Leaderboards. Real Progress.</h3>
            <p className="text-sm text-fm-muted mt-1 max-w-xl">
              Every focus session duration is cross-checked against server wall-clock timestamps to
              prevent manipulation — so streaks, challenge wins, and rankings stay genuinely earned.
            </p>
          </div>
        </div>
        <Link to="/register" className="fm-btn-primary shrink-0">
          Create Free Account
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </section>

    {/* Footer */}
    <footer className="mt-auto border-t border-fm-border py-8 px-5 sm:px-8">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-fm-muted">
        <BrandLogo size="sm" />
        <p>© {new Date().getFullYear()} FocusMate — Study Together. Stay Focused. Achieve More.</p>
        <div className="flex items-center gap-5">
          <Link to="/login" className="hover:text-fm-text">
            Sign In
          </Link>
          <Link to="/register" className="hover:text-fm-text">
            Register
          </Link>
        </div>
      </div>
    </footer>
  </div>
);
