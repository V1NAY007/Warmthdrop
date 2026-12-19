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
        className="fixed inset-0 bg-[#0B161D]/65 backdrop-blur-[2px]"
      />

      <aside className="relative z-50 flex h-full w-full max-w-md flex-col border-l border-[#DCEBF2]/15 bg-[#0B161D] font-mono text-[#DCEBF2] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#DCEBF2]/12 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#C85A32]/40 bg-[#C85A32]/15 text-[#C85A32]">
              <Database className="h-4 w-4" strokeWidth={1.9} />
            </div>
            <div>
              <h2 className="font-sans text-sm font-bold text-[#FAF8F4]">AWS Inspector</h2>
              <p className="text-[10px] tracking-wide text-[#DCEBF2]/55 uppercase">
                S3 &amp; DynamoDB Telemetry
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#DCEBF2]/15 p-1.5 text-[#DCEBF2]/65 transition hover:border-[#DCEBF2]/40 hover:text-[#FAF8F4]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          <section className="space-y-3 rounded-xl border border-[#DCEBF2]/12 bg-[#0E1D27] p-4">
            <div className="flex items-center gap-2 text-[10px] font-semibold tracking-[0.14em] text-[#DCEBF2]/65 uppercase">
              <Globe className="h-3.5 w-3.5 text-[#DCEBF2]/80" />
              Endpoint &amp; Storage
            </div>

            <div className="space-y-2.5 text-xs">
              <div>
                <div className="text-[10px] tracking-wide text-[#DCEBF2]/50 uppercase">
                  API Base URL
                </div>
                <code className="mt-1 block break-all rounded-lg border border-[#DCEBF2]/10 bg-[#081117] px-2.5 py-2 text-[11px] text-[#DCEBF2]">
                  {snapshot.apiBaseUrl}
                </code>
              </div>

              <div>
                <div className="text-[10px] tracking-wide text-[#DCEBF2]/50 uppercase">
                  Active S3 Bucket
                </div>
                <code className="mt-1 flex items-center gap-1.5 break-all rounded-lg border border-[#DCEBF2]/10 bg-[#081117] px-2.5 py-2 text-[11px] text-[#FAF8F4]">
                  <HardDrive className="h-3.5 w-3.5 shrink-0 text-[#C85A32]" />
                  {snapshot.activeBucket || 'warmthdrop-photos-local'}
                </code>
              </div>
            </div>
          </section>

          <section className="space-y-3 rounded-xl border border-[#DCEBF2]/12 bg-[#0E1D27] p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[10px] font-semibold tracking-[0.14em] text-[#DCEBF2]/65 uppercase">
                <ImageIcon className="h-3.5 w-3.5 text-[#C85A32]" />
                Latest S3 Object
              </div>
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                  snapshot.lastS3Verified
                    ? 'border-[#1F4E43] bg-[#1F4E43]/40 text-[#DCEBF2]'
                    : 'border-[#C85A32]/50 bg-[#C85A32]/15 text-[#FAF8F4]'
                }`}
              >
                {snapshot.lastS3Verified ? (
                  <>
                    <ShieldCheck className="h-3 w-3" />
                    s3Verified: true
                  </>
                ) : (
                  <>
                    <ShieldAlert className="h-3 w-3 text-[#C85A32]" />
                    s3Verified: false
                  </>
                )}
              </span>
            </div>

            <div className="space-y-2.5 text-xs">
              <div>
                <div className="text-[10px] tracking-wide text-[#DCEBF2]/50 uppercase">
                  imageKey
                </div>
                <code className="mt-1 block break-all rounded-lg border border-[#DCEBF2]/10 bg-[#081117] px-2.5 py-2 text-[11px] text-[#FAF8F4]">
                  {snapshot.lastImageKey || 'No object selected yet'}
                </code>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-lg border border-[#DCEBF2]/10 bg-[#081117] p-2.5">
                  <div className="text-[10px] text-[#DCEBF2]/50">imageSizeBytes</div>
                  <div className="mt-1 text-[11px] font-medium text-[#FAF8F4]">
                    {snapshot.lastImageSizeBytes !== undefined
                      ? `${snapshot.lastImageSizeBytes.toLocaleString()} (${formatBytes(snapshot.lastImageSizeBytes)})`
                      : '—'}
                  </div>
                </div>
                <div className="rounded-lg border border-[#DCEBF2]/10 bg-[#081117] p-2.5">
                  <div className="text-[10px] text-[#DCEBF2]/50">contentType</div>
                  <div className="mt-1 truncate text-[11px] font-medium text-[#FAF8F4]">
                    {snapshot.lastContentType || '—'}
                  </div>
                </div>
              </div>

              <div>
                <div className="text-[10px] tracking-wide text-[#DCEBF2]/50 uppercase">
                  DynamoDB itemId
                </div>
                <code className="mt-1 block break-all rounded-lg border border-[#DCEBF2]/10 bg-[#081117] px-2.5 py-2 text-[11px] text-[#DCEBF2]">
                  {snapshot.lastItemId || '—'}
                </code>
              </div>
            </div>
          </section>

          <section className="space-y-3 rounded-xl border border-[#DCEBF2]/12 bg-[#0E1D27] p-4">
            <div className="flex items-center gap-2 text-[10px] font-semibold tracking-[0.14em] text-[#DCEBF2]/65 uppercase">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#DCEBF2]/80" />
              Status Transitions
            </div>

            {snapshot.transitions.length === 0 ? (
              <p className="font-sans text-xs leading-relaxed text-[#DCEBF2]/55">
                Publish a donation, reserve an item, or mark a pickup to inspect live DynamoDB
                state transitions.
              </p>
            ) : (
              <ul className="space-y-2">
                {snapshot.transitions.map((entry) => (
                  <li
                    key={entry.id}
                    className="rounded-lg border border-[#DCEBF2]/10 bg-[#081117] p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-sans text-xs font-semibold text-[#FAF8F4]">
                        {entry.title}
                      </span>
                      <span className="shrink-0 text-[10px] text-[#DCEBF2]/45">
                        {new Date(entry.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center gap-1.5 text-[10px]">
                      <span className="rounded bg-[#162C3B] px-1.5 py-0.5 text-[#DCEBF2]">
                        {entry.fromStatus}
                      </span>
                      <ArrowRight className="h-3 w-3 text-[#C85A32]" />
                      <span className="rounded bg-[#1F4E43]/70 px-1.5 py-0.5 text-[#FAF8F4]">
                        {entry.toStatus}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center justify-between text-[10px] text-[#DCEBF2]/45">
                      <span className="truncate">id: {entry.itemId}</span>
                      <span className="shrink-0 pl-2 font-sans">{entry.actor}</span>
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
