import {
  CheckCircle2,
  Clock,
  MapPin,
  PackageCheck,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import type { ReactNode } from 'react';
import type { DonationItemWithUrl, DonationStatus } from '../../../shared/types.js';
import { WarmthBadge } from './WarmthBadge.js';

interface ItemCardProps {
  item: DonationItemWithUrl;
  actions?: ReactNode;
  onInspect?: (item: DonationItemWithUrl) => void;
}

const STATUS_STYLE: Record<DonationStatus, { label: string; className: string }> = {
  AVAILABLE: {
    label: 'Available',
    className: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200',
  },
  CLAIMED: {
    label: 'Claimed',
    className: 'border-amber-400/45 bg-amber-500/15 text-amber-200',
  },
  PICKED_UP: {
    label: 'Picked Up',
    className: 'border-sky-400/35 bg-sky-500/15 text-sky-200',
  },
};

function formatCondition(condition: string): string {
  return condition
    .split('_')
    .map((part) => part.charAt(0) + part.slice(1).toLowerCase())
    .join(' ');
}

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const minutes = Math.max(0, Math.floor(diffMs / 60000));
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function ItemCard({ item, actions, onInspect }: ItemCardProps) {
  const badge = STATUS_STYLE[item.status];

  return (
    <article className="frost-card flex h-full flex-col overflow-hidden rounded-2xl">
      <div className="relative aspect-[3/2] w-full overflow-hidden bg-slate-900">
        {item.imageUrl ? (
          <img
            src={item.imageUrl}
            alt={item.title}
            loading="lazy"
            className="h-full w-full object-cover transition duration-300 hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-sm text-slate-500">
            Photo unavailable
          </div>
        )}

        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 bg-gradient-to-b from-slate-950/75 via-slate-950/25 to-transparent p-3">
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-sm ${badge.className}`}
          >
            {item.status === 'PICKED_UP' && <PackageCheck className="h-3 w-3" />}
            {item.status === 'CLAIMED' && <CheckCircle2 className="h-3 w-3" />}
            {badge.label}
          </span>

          <button
            type="button"
            onClick={() => onInspect?.(item)}
            className={`pointer-events-auto inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold backdrop-blur-sm transition ${
              item.s3Verified
                ? 'border-sky-400/40 bg-slate-950/70 text-sky-200 hover:border-sky-300'
                : 'border-amber-400/40 bg-slate-950/70 text-amber-200'
            }`}
            title="View S3 & DynamoDB details in AWS Inspector"
          >
            <ShieldCheck className="h-3 w-3" />
            {item.s3Verified ? 'S3 Verified' : 'Pending S3'}
          </button>
        </div>

        <div className="pointer-events-none absolute bottom-2.5 left-3 flex flex-wrap gap-1.5">
          <span className="rounded-md border border-slate-700/80 bg-slate-950/80 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-slate-200 uppercase backdrop-blur-sm">
            {item.category}
          </span>
          <span className="rounded-md border border-slate-700/80 bg-slate-950/80 px-2 py-0.5 text-[10px] font-semibold text-slate-300 backdrop-blur-sm">
            Size {item.size.replace('_', ' ')}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-base font-semibold leading-snug text-white">{item.title}</h3>
          <WarmthBadge rating={item.warmthRating} compact />
        </div>

        {item.notes && <p className="line-clamp-2 text-xs leading-relaxed text-slate-300">{item.notes}</p>}

        <div className="mt-auto space-y-1.5 pt-1 text-xs text-slate-400">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-sky-300" />
              {item.pickupZone}
            </span>
            <span className="inline-flex items-center gap-1">
              <Sparkles className="h-3 w-3 text-amber-300" />
              {formatCondition(item.condition)}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5">
              <User className="h-3.5 w-3.5 text-slate-500" />
              {item.donorName}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3 text-slate-500" />
              {formatRelativeTime(item.createdAt)}
            </span>
          </div>

          {item.claimedByShelter && (
            <div className="rounded-lg border border-amber-500/25 bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-amber-100">
              Shelter: <span className="font-semibold">{item.claimedByShelter}</span>
            </div>
          )}
        </div>

        {actions && <div className="pt-2">{actions}</div>}
      </div>
    </article>
  );
}
