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
      className="flex items-center gap-2.5"
      title={`Warmth ${rating}/5 — ${LABELS[rating]}`}
    >
      <div
        className="flex items-center gap-1"
        role="img"
        aria-label={`Warmth rating ${rating} out of 5: ${LABELS[rating]}`}
      >
        {[1, 2, 3, 4, 5].map((level) => (
          <span
            key={level}
            className={`h-1.5 w-4 rounded-full transition-colors ${
              level <= rating ? 'bg-[#C85A32]' : 'bg-[#E5E0D5]'
            }`}
          />
        ))}
      </div>
      <span className="font-mono text-[11px] font-medium whitespace-nowrap text-[#5A6870]">
        Warmth {rating}/5
      </span>
      {!compact && (
        <span className="text-[11px] text-[#5A6870]">· {LABELS[rating]}</span>
      )}
    </div>
  );
}
