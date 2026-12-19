import { Activity, Building2, HeartHandshake, Lock, LogOut, Snowflake } from 'lucide-react';
import type { AuthSession } from '../lib/auth.js';
import type { DemoRole } from '../types.js';

interface NavbarProps {
  role: DemoRole;
  onRoleChange: (role: DemoRole) => void;
  inspectorOpen: boolean;
  onToggleInspector: () => void;
  authSession: AuthSession | null;
  onOpenAuth: () => void;
  onSignOut: () => void;
  availableCount: number;
}

export function Navbar({
  role,
  onRoleChange,
  inspectorOpen,
  onToggleInspector,
  authSession,
  onOpenAuth,
  onSignOut,
  availableCount,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-400/30 bg-gradient-to-br from-sky-500/20 to-slate-900 shadow-inner shadow-sky-400/10">
            <Snowflake className="h-5 w-5 text-sky-300" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold tracking-tight text-white">WarmthDrop</span>
              <span className="hidden rounded-full border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 text-[11px] font-medium text-sky-300 sm:inline-block">
                {availableCount} live
              </span>
            </div>
            <p className="text-xs text-slate-400">Winter gear &amp; shelter matching</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="flex items-center rounded-xl border border-slate-700/80 bg-slate-900/90 p-1"
            role="group"
            aria-label="Demo role switcher"
          >
            <button
              type="button"
              onClick={() => onRoleChange('DONOR')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                role === 'DONOR'
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <HeartHandshake className="h-3.5 w-3.5" />
              Demo as Donor
            </button>
            <button
              type="button"
              onClick={() => onRoleChange('SHELTER')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                role === 'SHELTER'
                  ? 'bg-sky-400 text-slate-950 shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Building2 className="h-3.5 w-3.5" />
              Demo as Shelter
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleInspector}
            aria-expanded={inspectorOpen}
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
              inspectorOpen
                ? 'border-amber-400/60 bg-amber-500/15 text-amber-300'
                : 'border-slate-700/80 bg-slate-900/80 text-slate-200 hover:border-sky-400/50 hover:text-white'
            }`}
          >
            <Activity className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">AWS Inspector</span>
          </button>

          {authSession ? (
            <button
              type="button"
              onClick={onSignOut}
              className="flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-300 transition hover:bg-emerald-500/20"
              title={`Signed in as ${authSession.email}`}
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden max-w-[120px] truncate md:inline">{authSession.email}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-900/80 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-slate-500 hover:text-white"
            >
              <Lock className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign In</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
