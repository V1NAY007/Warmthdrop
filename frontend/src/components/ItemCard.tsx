import { Check, Clock, MapPin, Tag, User } from 'lucide-react';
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
    className: 'bg-[#1F4E43] text-[#FAF8F4]',
  },
  CLAIMED: {
    label: 'Claimed',
    className: 'bg-[#C85A32] text-[#FAF8F4]',
  },
  PICKED_UP: {
    label: 'Picked Up',
    className: 'bg-[#182226] text-[#DCEBF2]',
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
    <article className="wool-card flex h-full flex-col overflow-hidden rounded-2xl">
      <div className="relative aspect-[3/2] w-full overflow-hidden bg-[#ECE7DD]">
        {item.imageUrl ? (
          <img
            src={item.imageUrl}
            alt={item.title}
            loading="lazy"
            className="h-full w-full object-cover transition duration-300 hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-sm text-[#5A6870]">
            Photo unavailable
          </div>
        )}

        <span
          className={`pointer-events-none absolute top-3 left-3 rounded-full px-2.5 py-1 text-[11px] font-semibold tracking-wide shadow-sm ${badge.className}`}
        >
          {badge.label}
        </span>

        {onInspect && (
          <button
            type="button"
            onClick={() => onInspect(item)}
            aria-label={item.s3Verified ? 'S3 Verified — open AWS Inspector' : 'Pending S3 verification — open AWS Inspector'}
            title={item.s3Verified ? 'S3 Verified — view object details' : 'Pending S3 verification'}
            className={`absolute top-3 right-3 flex h-7 w-7 items-center justify-center rounded-full border backdrop-blur-md transition ${
              item.s3Verified
                ? 'border-white/40 bg-[#0E1D27]/60 text-[#FAF8F4] hover:bg-[#1F4E43]'
                : 'border-white/30 bg-[#0E1D27]/50 text-[#DCEBF2]/70 hover:bg-[#C85A32]'
            }`}
          >
            <Check className="h-3.5 w-3.5" strokeWidth={2.4} />
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2 font-mono text-[10px] font-medium tracking-[0.12em] text-[#5A6870] uppercase">
          <span>
            {item.category} · SIZE {item.size.replace('_', ' ')}
          </span>
          <span className="inline-flex items-center gap-1 normal-case tracking-normal text-[11px]">
            <Tag className="h-3 w-3 text-[#1F4E43]" strokeWidth={1.8} />
            {formatCondition(item.condition)}
          </span>
        </div>

        <h3 className="font-display mt-2 text-lg leading-snug font-semibold text-[#182226]">
          {item.title}
        </h3>

        <div className="mt-2.5">
          <WarmthBadge rating={item.warmthRating} compact />
        </div>

        <p className="mt-3 line-clamp-2 min-h-[2.4rem] text-[13px] leading-relaxed text-[#5A6870]">
          {item.notes || 'Ready for local shelter pickup.'}
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E0D5] pt-3 text-xs text-[#5A6870]">
          <span className="inline-flex items-center gap-1.5 font-medium text-[#182226]">
            <MapPin className="h-3.5 w-3.5 text-[#C85A32]" strokeWidth={1.9} />
            {item.pickupZone}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3 w-3" strokeWidth={1.8} />
            {formatRelativeTime(item.createdAt)}
          </span>
        </div>

        <div className="mt-1.5 flex items-center gap-1.5 text-xs text-[#5A6870]">
          <User className="h-3.5 w-3.5" strokeWidth={1.8} />
          <span>Shared by {item.donorName}</span>
        </div>

        {item.claimedByShelter && (
          <div className="mt-3 rounded-xl border border-[#1F4E43]/20 bg-[#E6F0ED] px-3 py-2 text-xs text-[#1F4E43]">
            Reserved for <span className="font-semibold">{item.claimedByShelter}</span>
          </div>
        )}

        {actions && <div className="mt-auto pt-4">{actions}</div>}
      </div>
    </article>
  );
}
