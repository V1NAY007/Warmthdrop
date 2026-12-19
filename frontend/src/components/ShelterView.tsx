import {
  AlertTriangle,
  CheckCircle2,
  PackageCheck,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  type DonationItemWithUrl,
  ITEM_CATEGORIES,
  type ItemCategory,
  PICKUP_ZONES,
} from '../../../shared/types.js';
import { ItemCard } from './ItemCard.js';

interface ShelterViewProps {
  items: DonationItemWithUrl[];
  shelterName: string;
  onShelterNameChange: (name: string) => void;
  onClaim: (item: DonationItemWithUrl) => Promise<void>;
  onMarkPickedUp: (item: DonationItemWithUrl) => Promise<void>;
  onReleaseClaim: (item: DonationItemWithUrl) => Promise<void>;
  onInspectItem: (item: DonationItemWithUrl) => void;
  conflictMessage: string | null;
  onDismissConflict: () => void;
}

type ShelterTab = 'AVAILABLE' | 'CLAIMED_PICKUPS';

export function ShelterView({
  items,
  shelterName,
  onShelterNameChange,
  onClaim,
  onMarkPickedUp,
  onReleaseClaim,
  onInspectItem,
  conflictMessage,
  onDismissConflict,
}: ShelterViewProps) {
  const [tab, setTab] = useState<ShelterTab>('AVAILABLE');
  const [categoryFilter, setCategoryFilter] = useState<ItemCategory | 'ALL'>('ALL');
  const [zoneFilter, setZoneFilter] = useState<string>('ALL');
  const [warmthMin, setWarmthMin] = useState<number>(1);
  const [busyId, setBusyId] = useState<string | null>(null);

  const availableItems = useMemo(
    () => items.filter((item) => item.status === 'AVAILABLE'),
    [items],
  );
  const claimedOrPickedItems = useMemo(
    () => items.filter((item) => item.status === 'CLAIMED' || item.status === 'PICKED_UP'),
    [items],
  );

  const filteredAvailable = useMemo(() => {
    return availableItems.filter((item) => {
      if (categoryFilter !== 'ALL' && item.category !== categoryFilter) return false;
      if (zoneFilter !== 'ALL' && item.pickupZone !== zoneFilter) return false;
      if (item.warmthRating < warmthMin) return false;
      return true;
    });
  }, [availableItems, categoryFilter, zoneFilter, warmthMin]);

  const zones = useMemo(() => {
    const unique = new Set<string>(PICKUP_ZONES);
    for (const item of items) {
      if (item.pickupZone) unique.add(item.pickupZone);
    }
    return Array.from(unique);
  }, [items]);

  async function runAction(
    item: DonationItemWithUrl,
    fn: (target: DonationItemWithUrl) => Promise<void>,
  ) {
    setBusyId(item.itemId);
    try {
      await fn(item);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="frost-glass-panel flex flex-col gap-5 rounded-2xl p-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#FAF8F4]">
              Shelter Dispatch
            </h1>
            <span className="rounded-full border border-[#DCEBF2]/30 bg-[#1F4E43]/85 px-3 py-1 font-mono text-[11px] font-medium text-[#FAF8F4]">
              {availableItems.length} ready for pickup
            </span>
          </div>
          <p className="max-w-xl text-sm leading-relaxed text-[#DCEBF2]/85">
            Real-time community coat &amp; blanket inventory ready for local pickup.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label className="text-xs font-medium text-[#DCEBF2]/80" htmlFor="shelter-name">
            Reserving for
          </label>
          <input
            id="shelter-name"
            type="text"
            value={shelterName}
            onChange={(e) => onShelterNameChange(e.target.value)}
            className="w-60 rounded-xl border border-white/25 bg-[#FAF8F4] px-3.5 py-2 text-xs font-semibold text-[#182226] shadow-sm focus:border-[#C85A32] focus:outline-none"
          />
        </div>
      </div>

      {conflictMessage && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#C85A32]/50 bg-[#FAF8F4] px-4 py-3 text-xs text-[#182226] shadow-md">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0 text-[#C85A32]" />
            <span>
              <strong className="font-semibold text-[#8D3718]">Already reserved:</strong>{' '}
              {conflictMessage}
            </span>
          </div>
          <button
            type="button"
            onClick={onDismissConflict}
            className="rounded-lg border border-[#E5E0D5] px-2.5 py-1 text-[11px] font-semibold text-[#5A6870] transition hover:border-[#182226] hover:text-[#182226]"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="inline-flex w-fit items-center gap-1 rounded-xl border border-white/15 bg-[#0B161D]/55 p-1 backdrop-blur-md">
          <button
            type="button"
            onClick={() => setTab('AVAILABLE')}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
              tab === 'AVAILABLE'
                ? 'bg-[#FAF8F4] text-[#182226] shadow-sm'
                : 'text-[#DCEBF2]/80 hover:text-[#FAF8F4]'
            }`}
          >
            Available Gear ({availableItems.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('CLAIMED_PICKUPS')}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
              tab === 'CLAIMED_PICKUPS'
                ? 'bg-[#C85A32] text-[#FAF8F4] shadow-sm'
                : 'text-[#DCEBF2]/80 hover:text-[#FAF8F4]'
            }`}
          >
            Claimed Pickups ({claimedOrPickedItems.length})
          </button>
        </div>

        {tab === 'AVAILABLE' && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 pr-1 font-medium text-[#DCEBF2]/80">
              <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.8} />
              Filter
            </span>

            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as ItemCategory | 'ALL')}
              className="alpine-select rounded-xl px-3 py-2 text-xs font-medium shadow-sm"
            >
              <option value="ALL">All categories</option>
              {ITEM_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat.charAt(0) + cat.slice(1).toLowerCase()}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by pickup zone"
              value={zoneFilter}
              onChange={(e) => setZoneFilter(e.target.value)}
              className="alpine-select rounded-xl px-3 py-2 text-xs font-medium shadow-sm"
            >
              <option value="ALL">All pickup zones</option>
              {zones.map((zone) => (
                <option key={zone} value={zone}>
                  {zone}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by minimum warmth"
              value={warmthMin}
              onChange={(e) => setWarmthMin(Number(e.target.value))}
              className="alpine-select rounded-xl px-3 py-2 text-xs font-medium shadow-sm"
            >
              <option value={1}>Any warmth (1+)</option>
              <option value={3}>Mid-winter (3+)</option>
              <option value={4}>Heavy freeze (4+)</option>
              <option value={5}>Sub-zero only (5)</option>
            </select>
          </div>
        )}
      </div>

      {tab === 'AVAILABLE' ? (
        filteredAvailable.length === 0 ? (
          <div className="wool-panel rounded-2xl p-12 text-center">
            <p className="font-display text-xl font-semibold text-[#182226]">
              No matching winter gear right now
            </p>
            <p className="mt-1.5 text-sm text-[#5A6870]">
              Try widening your filters or switch to Donor view to post fresh coats and blankets.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredAvailable.map((item) => (
              <ItemCard
                key={item.itemId}
                item={item}
                onInspect={onInspectItem}
                actions={
                  <button
                    type="button"
                    disabled={busyId === item.itemId}
                    onClick={() => runAction(item, onClaim)}
                    className="w-full rounded-xl bg-[#C85A32] px-4 py-2.5 text-xs font-semibold tracking-wide text-[#FAF8F4] shadow-sm transition hover:bg-[#B04A25] disabled:opacity-60"
                  >
                    {busyId === item.itemId ? 'Reserving...' : 'Claim for Shelter'}
                  </button>
                }
              />
            ))}
          </div>
        )
      ) : claimedOrPickedItems.length === 0 ? (
        <div className="wool-panel rounded-2xl p-12 text-center">
          <PackageCheck className="mx-auto h-7 w-7 text-[#5A6870]" strokeWidth={1.7} />
          <p className="font-display mt-3 text-xl font-semibold text-[#182226]">
            No claimed pickups yet
          </p>
          <p className="mt-1.5 text-sm text-[#5A6870]">
            Reserve any available coat or blanket to coordinate pickup with the donor.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {claimedOrPickedItems.map((item) => (
            <ItemCard
              key={item.itemId}
              item={item}
              onInspect={onInspectItem}
              actions={
                item.status === 'CLAIMED' ? (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={busyId === item.itemId}
                      onClick={() => runAction(item, onMarkPickedUp)}
                      className="flex items-center justify-center gap-1.5 rounded-xl bg-[#1F4E43] px-3 py-2.5 text-xs font-semibold text-[#FAF8F4] transition hover:bg-[#173D34] disabled:opacity-60"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2} />
                      Mark Picked Up
                    </button>
                    <button
                      type="button"
                      disabled={busyId === item.itemId}
                      onClick={() => runAction(item, onReleaseClaim)}
                      className="flex items-center justify-center gap-1.5 rounded-xl border border-[#D6CFC1] bg-white px-3 py-2.5 text-xs font-semibold text-[#182226] transition hover:border-[#C85A32] hover:text-[#C85A32] disabled:opacity-60"
                    >
                      <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.9} />
                      Release
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={busyId === item.itemId}
                    onClick={() => runAction(item, onReleaseClaim)}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#D6CFC1] bg-white px-3 py-2.5 text-xs font-semibold text-[#5A6870] transition hover:border-[#182226] hover:text-[#182226] disabled:opacity-60"
                  >
                    <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.9} />
                    Reopen Listing
                  </button>
                )
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
