import {
  Activity,
  Building2,
  HeartHandshake,
  Lock,
  LogOut,
  Snowflake,
  Trees,
} from 'lucide-react';
import type { AuthSession } from '../lib/auth.js';
import type { DemoRole } from '../types.js';

interface NavbarProps {
  role: DemoRole;
  onRoleChange: (role: DemoRole) => void;
  inspectorOpen: boolean;
  onToggleInspector: () => void;
  snowEnabled: boolean;
  onToggleSnow: () => void;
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
  snowEnabled,
  onToggleSnow,
  authSession,
  onOpenAuth,
  onSignOut,
  availableCount,
}: NavbarProps) {
  return (
    <header className="winter-header sticky top-0 z-30">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#DCEBF2]/20 bg-[#1F4E43]/80 text-[#FAF8F4]">
            <Trees className="h-5 w-5" strokeWidth={1.8} />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <span className="font-display text-xl font-bold tracking-tight text-[#FAF8F4]">
                WarmthDrop
              </span>
              <span className="hidden rounded-full border border-[#DCEBF2]/25 bg-[#DCEBF2]/12 px-2.5 py-0.5 font-mono text-[10px] font-medium text-[#DCEBF2] sm:inline-block">
                {availableCount} available
              </span>
            </div>
            <p className="text-[11px] font-medium tracking-wide text-[#DCEBF2]/70">
              Community winter coat &amp; blanket exchange
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="flex items-center rounded-xl border border-white/15 bg-[#0B161D]/60 p-1"
            role="group"
            aria-label="Demo role switcher"
          >
            <button
              type="button"
              onClick={() => onRoleChange('DONOR')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                role === 'DONOR'
                  ? 'bg-[#C85A32] text-[#FAF8F4] shadow-sm'
                  : 'text-[#DCEBF2]/80 hover:text-[#FAF8F4]'
              }`}
            >
              <HeartHandshake className="h-3.5 w-3.5" strokeWidth={1.9} />
              Demo as Donor
            </button>
            <button
              type="button"
              onClick={() => onRoleChange('SHELTER')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                role === 'SHELTER'
                  ? 'bg-[#DCEBF2] text-[#182226] shadow-sm'
                  : 'text-[#DCEBF2]/80 hover:text-[#FAF8F4]'
              }`}
            >
              <Building2 className="h-3.5 w-3.5" strokeWidth={1.9} />
              Demo as Shelter
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleSnow}
            aria-pressed={snowEnabled}
            title={snowEnabled ? 'Pause snowfall' : 'Resume snowfall'}
            className={`flex h-9 w-9 items-center justify-center rounded-xl border transition ${
              snowEnabled
                ? 'border-[#DCEBF2]/30 bg-[#DCEBF2]/14 text-[#FAF8F4]'
                : 'border-white/15 bg-[#0B161D]/45 text-[#DCEBF2]/50 hover:text-[#DCEBF2]'
            }`}
          >
            <Snowflake className={`h-4 w-4 ${snowEnabled ? '' : 'opacity-60'}`} strokeWidth={1.8} />
            <span className="sr-only">{snowEnabled ? 'Snow on' : 'Snow off'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleInspector}
            aria-expanded={inspectorOpen}
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
              inspectorOpen
                ? 'border-[#C85A32]/70 bg-[#C85A32]/20 text-[#FAF8F4]'
                : 'border-white/15 bg-[#0B161D]/45 text-[#DCEBF2]/85 hover:border-[#DCEBF2]/35 hover:text-[#FAF8F4]'
            }`}
          >
            <Activity className="h-3.5 w-3.5" strokeWidth={1.9} />
            <span className="hidden sm:inline">AWS Inspector</span>
          </button>

          {authSession ? (
            <button
              type="button"
              onClick={onSignOut}
              className="flex items-center gap-1.5 rounded-xl border border-[#1F4E43] bg-[#1F4E43]/70 px-3 py-2 text-xs font-medium text-[#FAF8F4] transition hover:bg-[#1F4E43]"
              title={`Signed in as ${authSession.email}`}
            >
              <LogOut className="h-3.5 w-3.5" strokeWidth={1.9} />
              <span className="hidden max-w-[120px] truncate md:inline">{authSession.email}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#0B161D]/45 px-3 py-2 text-xs font-medium text-[#DCEBF2]/85 transition hover:border-[#DCEBF2]/35 hover:text-[#FAF8F4]"
            >
              <Lock className="h-3.5 w-3.5" strokeWidth={1.9} />
              <span className="hidden sm:inline">Sign In</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
