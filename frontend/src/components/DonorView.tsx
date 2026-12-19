import {
  AlertCircle,
  CheckCircle2,
  ImagePlus,
  Loader2,
  UploadCloud,
} from 'lucide-react';
import { type DragEvent, type FormEvent, useRef, useState } from 'react';
import {
  ALLOWED_UPLOAD_CONTENT_TYPES,
  type AllowedUploadContentType,
  type DonationItem,
  type DonationItemWithUrl,
  ITEM_CATEGORIES,
  ITEM_CONDITIONS,
  ITEM_SIZES,
  type ItemCategory,
  type ItemCondition,
  type ItemSize,
  PICKUP_ZONES,
  type WarmthRating,
} from '../../../shared/types.js';
import { createItem, requestUploadUrl, uploadFileToS3 } from '../lib/api.js';
import { ItemCard } from './ItemCard.js';

interface DonorViewProps {
  items: DonationItemWithUrl[];
  donorNameDefault: string;
  authToken?: string;
  onItemCreated: (item: DonationItem, bucket: string) => void;
  onInspectItem: (item: DonationItemWithUrl) => void;
}

type UploadStage = 'idle' | 'signing' | 'uploading' | 'saving' | 'done';

const WARMTH_LABELS: Record<WarmthRating, string> = {
  1: 'Light layer',
  2: 'Chilly weather',
  3: 'Mid-winter',
  4: 'Heavy freeze',
  5: 'Sub-zero',
};

export function DonorView({
  items,
  donorNameDefault,
  authToken,
  onItemCreated,
  onInspectItem,
}: DonorViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ItemCategory>('JACKET');
  const [size, setSize] = useState<ItemSize>('L');
  const [warmthRating, setWarmthRating] = useState<WarmthRating>(4);
  const [condition, setCondition] = useState<ItemCondition>('LIKE_NEW');
  const [pickupZone, setPickupZone] = useState<string>(PICKUP_ZONES[0]);
  const [donorName, setDonorName] = useState(donorNameDefault);
  const [notes, setNotes] = useState('');

  const [stage, setStage] = useState<UploadStage>('idle');
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const busy = stage === 'signing' || stage === 'uploading' || stage === 'saving';

  function selectFile(candidate: File | undefined) {
    setError(null);
    setSuccessMsg(null);
    if (!candidate) return;

    if (!ALLOWED_UPLOAD_CONTENT_TYPES.includes(candidate.type as AllowedUploadContentType)) {
      setError('Please choose a JPEG, PNG, or WebP photo.');
      return;
    }
    if (candidate.size > 10 * 1024 * 1024) {
      setError('Image must be 10 MB or smaller.');
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(candidate);
    setPreviewUrl(URL.createObjectURL(candidate));
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
    selectFile(e.dataTransfer.files?.[0]);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (!file) {
      setError('Add a photo of the winter gear before publishing.');
      return;
    }

    if (!title.trim() || !donorName.trim()) {
      setError('Title and donor name are required.');
      return;
    }

    try {
      setStage('signing');
      setProgress(5);
      const { itemId, imageKey, uploadUrl, bucket } = await requestUploadUrl(
        file.type as AllowedUploadContentType,
        authToken,
      );

      setStage('uploading');
      await uploadFileToS3(uploadUrl, file, (pct) => {
        setProgress(Math.max(5, pct));
      });

      setStage('saving');
      const created = await createItem(
        {
          itemId,
          imageKey,
          title: title.trim(),
          category,
          size,
          warmthRating,
          condition,
          pickupZone,
          donorName: donorName.trim(),
          notes: notes.trim() || undefined,
        },
        authToken,
      );

      setStage('done');
      setSuccessMsg(
        `"${created.title}" is now live for local shelters${created.s3Verified ? ' with a verified photo.' : '.'}`,
      );
      onItemCreated(created, bucket);

      setTitle('');
      setNotes('');
      setFile(null);
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
        setPreviewUrl(null);
      }
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err) {
      setStage('idle');
      setProgress(0);
      setError(err instanceof Error ? err.message : 'Failed to publish donation');
    }
  }

  const stageLabel: Record<UploadStage, string> = {
    idle: 'Publish Donation',
    signing: 'Preparing secure upload...',
    uploading: `Uploading photo (${progress}%)...`,
    saving: 'Publishing listing...',
    done: 'Share Another Item',
  };

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <section className="lg:col-span-5">
        <div className="wool-panel rounded-2xl p-6">
          <div className="mb-5 border-b border-[#E5E0D5] pb-4">
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#182226]">
              Share Winter Gear
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-[#5A6870]">
              Post clean coats, heavy blankets, sweaters, or thermals so nearby shelters can
              reserve them for pickup.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              onClick={() => !busy && fileInputRef.current?.click()}
              className={`group relative flex cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed p-5 text-center transition ${
                dragging
                  ? 'border-[#C85A32] bg-[#C85A32]/8'
                  : previewUrl
                    ? 'border-[#1F4E43] bg-[#E6F0ED]/50'
                    : 'border-[#1F4E43]/45 bg-[#E6F0ED]/40 hover:border-[#1F4E43] hover:bg-[#E6F0ED]/70'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => selectFile(e.target.files?.[0])}
              />

              {previewUrl && file ? (
                <div className="w-full space-y-2.5">
                  <div className="overflow-hidden rounded-xl border border-[#E5E0D5] bg-white p-1 shadow-sm">
                    <img
                      src={previewUrl}
                      alt="Selected winter gear preview"
                      className="mx-auto max-h-48 w-full rounded-lg object-cover"
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#182226]">
                    <span className="truncate font-medium">{file.name}</span>
                    <span className="shrink-0 pl-2 font-mono text-[11px] text-[#5A6870]">
                      {(file.size / 1024).toFixed(1)} KB
                    </span>
                  </div>
                </div>
              ) : (
                <div className="space-y-2 py-5">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#1F4E43]/20 bg-white text-[#1F4E43] shadow-sm transition group-hover:scale-105">
                    <ImagePlus className="h-5 w-5" strokeWidth={1.8} />
                  </div>
                  <div className="text-sm font-semibold text-[#182226]">
                    Drop a photo or click to browse
                  </div>
                  <div className="font-mono text-[11px] text-[#5A6870]">
                    JPEG · PNG · WEBP · MAX 10 MB
                  </div>
                </div>
              )}
            </div>

            {busy && (
              <div className="space-y-2 rounded-xl border border-[#E5E0D5] bg-white p-3.5 shadow-sm">
                <div className="flex items-center justify-between text-xs text-[#182226]">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#C85A32]" />
                    {stageLabel[stage]}
                  </span>
                  <span className="font-mono font-medium text-[#5A6870]">{progress}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#E5E0D5]">
                  <div
                    className="h-full rounded-full bg-[#C85A32] transition-all duration-150"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}

            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-[#C85A32]/35 bg-[#FDF1EC] px-3.5 py-2.5 text-xs text-[#8D3718]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#C85A32]" />
                <span>{error}</span>
              </div>
            )}

            {successMsg && (
              <div className="flex items-start gap-2 rounded-xl border border-[#1F4E43]/25 bg-[#E6F0ED] px-3.5 py-2.5 text-xs text-[#1F4E43]">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            <div>
              <label
                className="mb-1.5 block text-xs font-semibold text-[#182226]"
                htmlFor="donor-title"
              >
                Item Title
              </label>
              <input
                id="donor-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Heavy Down Winter Parka"
                className="wool-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  className="mb-1.5 block text-xs font-semibold text-[#182226]"
                  htmlFor="donor-category"
                >
                  Category
                </label>
                <select
                  id="donor-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ItemCategory)}
                  className="wool-input w-full rounded-xl px-3 py-2.5 text-sm"
                >
                  {ITEM_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat.charAt(0) + cat.slice(1).toLowerCase()}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  className="mb-1.5 block text-xs font-semibold text-[#182226]"
                  htmlFor="donor-size"
                >
                  Size
                </label>
                <select
                  id="donor-size"
                  value={size}
                  onChange={(e) => setSize(e.target.value as ItemSize)}
                  className="wool-input w-full rounded-xl px-3 py-2.5 text-sm"
                >
                  {ITEM_SIZES.map((s) => (
                    <option key={s} value={s}>
                      {s.replace('_', ' ')}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="font-semibold text-[#182226]">Warmth Rating</span>
                <span className="font-mono text-[11px] font-medium text-[#C85A32]">
                  {warmthRating}/5 · {WARMTH_LABELS[warmthRating]}
                </span>
              </div>
              <div className="grid grid-cols-5 gap-2">
                {([1, 2, 3, 4, 5] as WarmthRating[]).map((rating) => {
                  const active = rating <= warmthRating;
                  return (
                    <button
                      key={rating}
                      type="button"
                      onClick={() => setWarmthRating(rating)}
                      className={`group flex flex-col items-center gap-1.5 rounded-xl border py-2.5 transition ${
                        rating === warmthRating
                          ? 'border-[#C85A32] bg-[#FDF1EC]'
                          : 'border-[#E5E0D5] bg-white hover:border-[#C85A32]/50'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-8 rounded-full transition-colors ${
                          active ? 'bg-[#C85A32]' : 'bg-[#E5E0D5]'
                        }`}
                      />
                      <span className="font-mono text-[11px] font-semibold text-[#182226]">
                        {rating}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  className="mb-1.5 block text-xs font-semibold text-[#182226]"
                  htmlFor="donor-condition"
                >
                  Condition
                </label>
                <select
                  id="donor-condition"
                  value={condition}
                  onChange={(e) => setCondition(e.target.value as ItemCondition)}
                  className="wool-input w-full rounded-xl px-3 py-2.5 text-sm"
                >
                  {ITEM_CONDITIONS.map((cond) => (
                    <option key={cond} value={cond}>
                      {cond
                        .split('_')
                        .map((part) => part.charAt(0) + part.slice(1).toLowerCase())
                        .join(' ')}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  className="mb-1.5 block text-xs font-semibold text-[#182226]"
                  htmlFor="donor-zone"
                >
                  Pickup Zone
                </label>
                <select
                  id="donor-zone"
                  value={pickupZone}
                  onChange={(e) => setPickupZone(e.target.value)}
                  className="wool-input w-full rounded-xl px-3 py-2.5 text-sm"
                >
                  {PICKUP_ZONES.map((zone) => (
                    <option key={zone} value={zone}>
                      {zone}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                className="mb-1.5 block text-xs font-semibold text-[#182226]"
                htmlFor="donor-name"
              >
                Donor Name
              </label>
              <input
                id="donor-name"
                type="text"
                required
                value={donorName}
                onChange={(e) => setDonorName(e.target.value)}
                placeholder="Your name or community group"
                className="wool-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label
                className="mb-1.5 block text-xs font-semibold text-[#182226]"
                htmlFor="donor-notes"
              >
                Care &amp; Pickup Notes <span className="font-normal text-[#5A6870]">(optional)</span>
              </label>
              <textarea
                id="donor-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Porch pickup window, fabric details, or sizing note..."
                className="wool-input w-full resize-none rounded-xl px-3.5 py-2 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#C85A32] px-4 py-3 text-sm font-semibold text-[#FAF8F4] shadow-sm transition hover:bg-[#B04A25] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <UploadCloud className="h-4 w-4" strokeWidth={2} />
              )}
              {stageLabel[stage]}
            </button>
          </form>
        </div>
      </section>

      <section className="space-y-5 lg:col-span-7">
        <div className="frost-glass-panel flex flex-wrap items-end justify-between gap-3 rounded-2xl px-5 py-4">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#FAF8F4]">
              My Donations
            </h2>
            <p className="mt-0.5 text-sm text-[#DCEBF2]/80">
              Track reservation status as local shelters coordinate pickups.
            </p>
          </div>
          <span className="rounded-full border border-[#DCEBF2]/25 bg-[#DCEBF2]/14 px-3 py-1 font-mono text-xs font-medium text-[#FAF8F4]">
            {items.length} listed
          </span>
        </div>

        {items.length === 0 ? (
          <div className="wool-panel rounded-2xl p-10 text-center text-sm text-[#5A6870]">
            No donations posted yet. Share your first coat or blanket using the form.
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2">
            {items.map((item) => (
              <ItemCard key={item.itemId} item={item} onInspect={onInspectItem} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
