import {
  AlertCircle,
  CheckCircle2,
  Flame,
  ImagePlus,
  Loader2,
  Snowflake,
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
        `"${created.title}" uploaded to S3 (${created.s3Verified ? 'verified' : 'pending verification'}) and listed for shelters.`,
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
    signing: 'Requesting S3 pre-signed URL...',
    uploading: `Uploading directly to S3 (${progress}%)...`,
    saving: 'Saving metadata to DynamoDB...',
    done: 'Publish Another Item',
  };

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <section className="lg:col-span-5">
        <div className="frost-panel rounded-2xl p-5 sm:p-6">
          <div className="mb-5">
            <h1 className="text-xl font-bold tracking-tight text-white">Share Warm Winter Gear</h1>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Photos upload directly from your browser to a private S3 bucket via pre-signed PUT
              URL, then DynamoDB notifies nearby shelters.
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
                  ? 'border-amber-400 bg-amber-500/10'
                  : previewUrl
                    ? 'border-sky-400/50 bg-slate-900/80'
                    : 'border-slate-700 bg-slate-900/50 hover:border-sky-400/60 hover:bg-slate-900/80'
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
                  <img
                    src={previewUrl}
                    alt="Selected winter gear preview"
                    className="mx-auto max-h-48 w-full rounded-xl object-cover"
                  />
                  <div className="flex items-center justify-between text-[11px] text-slate-300">
                    <span className="truncate font-medium">{file.name}</span>
                    <span className="shrink-0 pl-2 text-slate-400">
                      {(file.size / 1024).toFixed(1)} KB
                    </span>
                  </div>
                </div>
              ) : (
                <div className="space-y-2 py-4">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-700 bg-slate-800/80 text-sky-300 transition group-hover:border-sky-400/50">
                    <ImagePlus className="h-6 w-6" />
                  </div>
                  <div className="text-sm font-semibold text-white">
                    Drop a photo or click to browse
                  </div>
                  <div className="text-[11px] text-slate-400">JPEG, PNG, or WebP up to 10 MB</div>
                </div>
              )}
            </div>

            {busy && (
              <div className="space-y-1.5 rounded-xl border border-sky-500/30 bg-sky-500/10 p-3">
                <div className="flex items-center justify-between text-xs text-sky-200">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    {stageLabel[stage]}
                  </span>
                  <span className="font-mono">{progress}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-900">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-sky-400 to-amber-400 transition-all duration-150"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}

            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2.5 text-xs text-rose-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {successMsg && (
              <div className="flex items-start gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2.5 text-xs text-emerald-200">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300" htmlFor="donor-title">
                Item Title
              </label>
              <input
                id="donor-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Heavy Down Winter Parka"
                className="w-full rounded-xl border border-slate-700 bg-slate-950/90 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-sky-400 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  className="mb-1 block text-xs font-medium text-slate-300"
                  htmlFor="donor-category"
                >
                  Category
                </label>
                <select
                  id="donor-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ItemCategory)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/90 px-3 py-2.5 text-sm text-white focus:border-sky-400 focus:outline-none"
                >
                  {ITEM_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300" htmlFor="donor-size">
                  Size
                </label>
                <select
                  id="donor-size"
                  value={size}
                  onChange={(e) => setSize(e.target.value as ItemSize)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/90 px-3 py-2.5 text-sm text-white focus:border-sky-400 focus:outline-none"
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
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="font-medium text-slate-300">Warmth Rating</span>
                <span className="font-semibold text-amber-300">{warmthRating} / 5</span>
              </div>
              <div className="grid grid-cols-5 gap-2">
                {([1, 2, 3, 4, 5] as WarmthRating[]).map((rating) => {
                  const active = rating <= warmthRating;
                  return (
                    <button
                      key={rating}
                      type="button"
                      onClick={() => setWarmthRating(rating)}
                      className={`flex items-center justify-center gap-1 rounded-xl border py-2 text-xs font-semibold transition ${
                        active
                          ? 'border-amber-400/60 bg-amber-500/20 text-amber-200'
                          : 'border-slate-700 bg-slate-950/70 text-slate-400 hover:border-slate-500'
                      }`}
                    >
                      {active ? (
                        <Flame className="h-3.5 w-3.5 fill-amber-400/70 text-amber-400" />
                      ) : (
                        <Snowflake className="h-3 w-3 text-sky-400/50" />
                      )}
                      {rating}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  className="mb-1 block text-xs font-medium text-slate-300"
                  htmlFor="donor-condition"
                >
                  Condition
                </label>
                <select
                  id="donor-condition"
                  value={condition}
                  onChange={(e) => setCondition(e.target.value as ItemCondition)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/90 px-3 py-2.5 text-sm text-white focus:border-sky-400 focus:outline-none"
                >
                  {ITEM_CONDITIONS.map((cond) => (
                    <option key={cond} value={cond}>
                      {cond.replace('_', ' ')}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300" htmlFor="donor-zone">
                  Pickup Zone
                </label>
                <select
                  id="donor-zone"
                  value={pickupZone}
                  onChange={(e) => setPickupZone(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/90 px-3 py-2.5 text-sm text-white focus:border-sky-400 focus:outline-none"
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
              <label className="mb-1 block text-xs font-medium text-slate-300" htmlFor="donor-name">
                Donor Name
              </label>
              <input
                id="donor-name"
                type="text"
                required
                value={donorName}
                onChange={(e) => setDonorName(e.target.value)}
                placeholder="Your name or community group"
                className="w-full rounded-xl border border-slate-700 bg-slate-950/90 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-sky-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300" htmlFor="donor-notes">
                Care / Pickup Notes <span className="text-slate-500">(optional)</span>
              </label>
              <textarea
                id="donor-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Porch pickup window, washing notes, or sizing tip..."
                className="w-full resize-none rounded-xl border border-slate-700 bg-slate-950/90 px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-sky-400 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <UploadCloud className="h-4 w-4" />
              )}
              {stageLabel[stage]}
            </button>
          </form>
        </div>
      </section>

      <section className="space-y-4 lg:col-span-7">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-white">My Donations</h2>
            <p className="text-xs text-slate-400">
              Live status synced from DynamoDB with 1-hour pre-signed S3 photo URLs
            </p>
          </div>
          <span className="rounded-full border border-slate-700 bg-slate-900 px-3 py-1 text-xs font-semibold text-slate-300">
            {items.length} total items
          </span>
        </div>

        {items.length === 0 ? (
          <div className="frost-panel rounded-2xl p-10 text-center text-sm text-slate-400">
            No donations posted yet. Upload your first winter item using the form.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {items.map((item) => (
              <ItemCard key={item.itemId} item={item} onInspect={onInspectItem} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
