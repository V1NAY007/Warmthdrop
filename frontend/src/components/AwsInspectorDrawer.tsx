import {
  ArrowRight,
  CheckCircle2,
  Database,
  Globe,
  HardDrive,
  Image as ImageIcon,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { InspectorSnapshot } from '../types.js';

interface AwsInspectorDrawerProps {
  open: boolean;
  onClose: () => void;
  snapshot: InspectorSnapshot;
}

function formatBytes(bytes?: number): string {
  if (bytes === undefined) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function AwsInspectorDrawer({ open, onClose, snapshot }: AwsInspectorDrawerProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      <button
        type="button"
        aria-label="Close AWS Inspector"
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-[2px]"
      />

      <aside className="relative z-50 flex h-full w-full max-w-md flex-col border-l border-slate-700/80 bg-slate-950/95 shadow-2xl backdrop-blur-xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-amber-400/30 bg-amber-500/15 text-amber-300">
              <Database className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">AWS Inspector</h2>
              <p className="text-[11px] text-slate-400">Live S3 &amp; DynamoDB telemetry</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-800 p-1.5 text-slate-400 transition hover:border-slate-600 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          <section className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-slate-300 uppercase">
              <Globe className="h-3.5 w-3.5 text-sky-400" />
              Endpoint &amp; Storage
            </div>

            <div className="space-y-2.5 text-xs">
              <div>
                <div className="text-slate-400">API Base URL</div>
                <code className="mt-1 block break-all rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 font-mono text-[11px] text-sky-300">
                  {snapshot.apiBaseUrl}
                </code>
              </div>

              <div>
                <div className="text-slate-400">Active S3 Bucket</div>
                <code className="mt-1 flex items-center gap-1.5 break-all rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 font-mono text-[11px] text-amber-300">
                  <HardDrive className="h-3 w-3 shrink-0" />
                  {snapshot.activeBucket || 'warmthdrop-photos-local'}
                </code>
              </div>
            </div>
          </section>

          <section className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-slate-300 uppercase">
                <ImageIcon className="h-3.5 w-3.5 text-amber-400" />
                Most Recent Object
              </div>
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                  snapshot.lastS3Verified
                    ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
                    : 'border-amber-400/40 bg-amber-500/15 text-amber-300'
                }`}
              >
                {snapshot.lastS3Verified ? (
                  <>
                    <ShieldCheck className="h-3 w-3" />
                    s3Verified: true
                  </>
                ) : (
                  <>
                    <ShieldAlert className="h-3 w-3" />
                    s3Verified: false
                  </>
                )}
              </span>
            </div>

            <div className="space-y-2.5 text-xs">
              <div>
                <div className="text-slate-400">imageKey</div>
                <code className="mt-1 block break-all rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 font-mono text-[11px] text-slate-200">
                  {snapshot.lastImageKey || 'No object selected yet'}
                </code>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-lg border border-slate-800 bg-slate-950 p-2.5">
                  <div className="text-[11px] text-slate-400">imageSizeBytes</div>
                  <div className="mt-0.5 font-mono text-xs font-semibold text-white">
                    {snapshot.lastImageSizeBytes !== undefined
                      ? `${snapshot.lastImageSizeBytes.toLocaleString()} (${formatBytes(snapshot.lastImageSizeBytes)})`
                      : '—'}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-950 p-2.5">
                  <div className="text-[11px] text-slate-400">contentType</div>
                  <div className="mt-0.5 truncate font-mono text-xs font-semibold text-white">
                    {snapshot.lastContentType || '—'}
                  </div>
                </div>
              </div>

              <div>
                <div className="text-slate-400">DynamoDB itemId</div>
                <code className="mt-1 block break-all rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 font-mono text-[11px] text-sky-200">
                  {snapshot.lastItemId || '—'}
                </code>
              </div>
            </div>
          </section>

          <section className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-slate-300 uppercase">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
              DynamoDB Status Transitions
            </div>

            {snapshot.transitions.length === 0 ? (
              <p className="text-xs text-slate-400">
                Upload a donation, claim an item, or mark a pickup to watch live state transitions.
              </p>
            ) : (
              <ul className="space-y-2">
                {snapshot.transitions.map((entry) => (
                  <li
                    key={entry.id}
                    className="rounded-xl border border-slate-800 bg-slate-950/90 p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-semibold text-white">{entry.title}</span>
                      <span className="shrink-0 font-mono text-[10px] text-slate-500">
                        {new Date(entry.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-1.5 font-mono text-[11px]">
                      <span className="rounded bg-slate-800 px-1.5 py-0.5 text-slate-300">
                        {entry.fromStatus}
                      </span>
                      <ArrowRight className="h-3 w-3 text-amber-400" />
                      <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-emerald-300">
                        {entry.toStatus}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-500">
                      <span className="truncate font-mono">id: {entry.itemId}</span>
                      <span className="shrink-0 pl-2">{entry.actor}</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </aside>
    </div>
  );
}
