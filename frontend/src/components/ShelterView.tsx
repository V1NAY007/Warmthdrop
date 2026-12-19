import {
  AlertTriangle,
  CheckCircle2,
  Filter,
  HandHeart,
  PackageCheck,
  RotateCcw,
  Snowflake,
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

  async function runAction(item: DonationItemWithUrl, fn: (target: DonationItemWithUrl) => Promise<void>) {
    setBusyId(item.itemId);
    try {
      await fn(item);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="frost-panel flex flex-col gap-4 rounded-2xl p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-sky-400/35 bg-sky-500/15 text-sky-300">
            <Snowflake className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-white">Shelter Dispatch</h1>
              <span className="rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-200">
                {availableItems.length} ready to claim
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Claims execute an atomic DynamoDB conditional update to prevent double-booking.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-xs font-medium text-slate-400" htmlFor="shelter-name">
            Acting as
          </label>
          <input
            id="shelter-name"
            type="text"
            value={shelterName}
            onChange={(e) => onShelterNameChange(e.target.value)}
            className="w-56 rounded-xl border border-slate-700 bg-slate-950/90 px-3 py-2 text-xs font-semibold text-white focus:border-sky-400 focus:outline-none"
          />
        </div>
      </div>

      {conflictMessage && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-400/50 bg-amber-500/15 px-4 py-3 text-xs text-amber-100">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-300" />
            <span>
              <strong className="font-semibold">409 Conflict:</strong> {conflictMessage}
            </span>
          </div>
          <button
            type="button"
            onClick={onDismissConflict}
            className="rounded-lg border border-amber-400/40 px-2.5 py-1 text-[11px] font-semibold text-amber-200 hover:bg-amber-500/20"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/90 p-1">
          <button
            type="button"
            onClick={() => setTab('AVAILABLE')}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              tab === 'AVAILABLE'
                ? 'bg-sky-400 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Available Gear ({availableItems.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('CLAIMED_PICKUPS')}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              tab === 'CLAIMED_PICKUPS'
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Claimed Pickups ({claimedOrPickedItems.length})
          </button>
        </div>

        {tab === 'AVAILABLE' && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 text-slate-400">
              <Filter className="h-3.5 w-3.5" />
              Filters
            </span>

            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as ItemCategory | 'ALL')}
              className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-200 focus:border-sky-400 focus:outline-none"
            >
              <option value="ALL">All categories</option>
              {ITEM_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by pickup zone"
              value={zoneFilter}
              onChange={(e) => setZoneFilter(e.target.value)}
              className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-200 focus:border-sky-400 focus:outline-none"
            >
              <option value="ALL">All zones</option>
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
              className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-200 focus:border-sky-400 focus:outline-none"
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
          <div className="frost-panel rounded-2xl p-12 text-center">
            <Snowflake className="mx-auto h-8 w-8 text-sky-400/60" />
            <p className="mt-3 text-sm font-semibold text-white">No matching available items</p>
            <p className="mt-1 text-xs text-slate-400">
              Try widening your filters or switching to Donor mode to upload fresh winter gear.
            </p>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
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
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-amber-400 disabled:opacity-60"
                  >
                    <HandHeart className="h-4 w-4" />
                    {busyId === item.itemId ? 'Claiming...' : 'Claim Item'}
                  </button>
                }
              />
            ))}
          </div>
        )
      ) : claimedOrPickedItems.length === 0 ? (
        <div className="frost-panel rounded-2xl p-12 text-center">
          <PackageCheck className="mx-auto h-8 w-8 text-slate-500" />
          <p className="mt-3 text-sm font-semibold text-white">No claimed pickups yet</p>
          <p className="mt-1 text-xs text-slate-400">
            Claim any available item to coordinate pickup with the donor.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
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
                      className="flex items-center justify-center gap-1.5 rounded-xl bg-sky-400 px-3 py-2 text-xs font-bold text-slate-950 transition hover:bg-sky-300 disabled:opacity-60"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Mark Picked Up
                    </button>
                    <button
                      type="button"
                      disabled={busyId === item.itemId}
                      onClick={() => runAction(item, onReleaseClaim)}
                      className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-600 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-amber-400/60 hover:text-amber-200 disabled:opacity-60"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Release Claim
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={busyId === item.itemId}
                    onClick={() => runAction(item, onReleaseClaim)}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:border-sky-400/50 hover:text-white disabled:opacity-60"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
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
