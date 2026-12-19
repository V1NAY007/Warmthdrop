import { Flame, Snowflake } from 'lucide-react';
import type { WarmthRating } from '../../../shared/types.js';

interface WarmthBadgeProps {
  rating: WarmthRating;
  compact?: boolean;
}

const LABELS: Record<WarmthRating, string> = {
  1: 'Light layer',
  2: 'Chilly weather',
  3: 'Mid-winter',
  4: 'Heavy freeze',
  5: 'Sub-zero',
};

export function WarmthBadge({ rating, compact = false }: WarmthBadgeProps) {
  return (
    <div
      className="inline-flex items-center gap-1 rounded-full border border-slate-700/80 bg-slate-900/75 px-2.5 py-1"
      title={`Warmth ${rating}/5 — ${LABELS[rating]}`}
    >
      <div className="flex items-center gap-0.5" aria-label={`Warmth rating ${rating} out of 5`}>
        {[1, 2, 3, 4, 5].map((level) =>
          level <= rating ? (
            <Flame
              key={level}
              className={`h-3.5 w-3.5 ${
                rating >= 4 ? 'text-amber-400 fill-amber-400/80' : 'text-amber-300 fill-amber-300/60'
              }`}
            />
          ) : (
            <Snowflake key={level} className="h-3 w-3 text-sky-400/45" />
          ),
        )}
      </div>
      {!compact && <span className="ml-1 text-[11px] font-medium text-slate-300">{rating}/5</span>}
    </div>
  );
}
