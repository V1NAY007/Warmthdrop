import { AlertCircle, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { DonationItem, DonationItemWithUrl, DonationStatus } from '../../shared/types.js';
import { AlpineBackdrop } from './components/AlpineBackdrop.js';
import { AuthModal } from './components/AuthModal.js';
import { AwsInspectorDrawer } from './components/AwsInspectorDrawer.js';
import { DonorView } from './components/DonorView.js';
import { Navbar } from './components/Navbar.js';
import { ShelterView } from './components/ShelterView.js';
import { SnowfallCanvas } from './components/SnowfallCanvas.js';
import {
  API_BASE_URL,
  ApiError,
  claimItem,
  listItems,
  updateItemStatus,
} from './lib/api.js';
import type { AuthSession } from './lib/auth.js';
import type { DemoRole, InspectorSnapshot, StatusTransitionLog } from './types.js';

export function App() {
  const [role, setRole] = useState<DemoRole>('SHELTER');
  const [items, setItems] = useState<DonationItemWithUrl[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [conflictMessage, setConflictMessage] = useState<string | null>(null);

  const [shelterName, setShelterName] = useState('Harbor Street Warming Center');
  const [authSession, setAuthSession] = useState<AuthSession | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [snowEnabled, setSnowEnabled] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return true;
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const [activeBucket, setActiveBucket] = useState('warmthdrop-photos-local');
  const [inspectedItem, setInspectedItem] = useState<DonationItem | null>(null);
  const [transitions, setTransitions] = useState<StatusTransitionLog[]>([]);

  const recordTransition = useCallback(
    (
      itemId: string,
      title: string,
      fromStatus: DonationStatus | 'NEW',
      toStatus: DonationStatus,
      actor: string,
    ) => {
      setTransitions((prev) => [
        {
          id: `${itemId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          itemId,
          title,
          fromStatus,
          toStatus,
          timestamp: new Date().toISOString(),
          actor,
        },
        ...prev.slice(0, 14),
      ]);
    },
    [],
  );

  const fetchItems = useCallback(async () => {
    setLoadError(null);
    try {
      const data = await listItems();
      setItems(data);
      const latestWithBucket = data.find((i) => i.s3Bucket);
      if (latestWithBucket?.s3Bucket) {
        setActiveBucket(latestWithBucket.s3Bucket);
      }
      setInspectedItem((prev) => prev ?? data[0] ?? null);
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? `Unable to reach API at ${API_BASE_URL}: ${err.message}`
          : 'Unable to load donation items',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchItems();
  }, [fetchItems]);

  const availableCount = useMemo(
    () => items.filter((item) => item.status === 'AVAILABLE').length,
    [items],
  );

  async function handleItemCreated(created: DonationItem, bucket: string) {
    setActiveBucket(created.s3Bucket || bucket);
    setInspectedItem(created);
    recordTransition(created.itemId, created.title, 'NEW', created.status, created.donorName);
    await fetchItems();
  }

  async function handleClaim(item: DonationItemWithUrl) {
    setConflictMessage(null);
    const snapshot = items;

    setItems((prev) =>
      prev.map((entry) =>
        entry.itemId === item.itemId
          ? {
              ...entry,
              status: 'CLAIMED',
              claimedByShelter: shelterName,
              claimedAt: new Date().toISOString(),
            }
          : entry,
      ),
    );

    try {
      const updated = await claimItem(
        item.itemId,
        shelterName.trim() || 'Community Shelter',
        authSession?.idToken,
      );
      setItems((prev) =>
        prev.map((entry) => (entry.itemId === updated.itemId ? { ...entry, ...updated } : entry)),
      );
      setInspectedItem(updated);
      recordTransition(updated.itemId, updated.title, item.status, updated.status, shelterName);
    } catch (err) {
      setItems(snapshot);
      if (err instanceof ApiError && err.status === 409) {
        setConflictMessage(err.message);
        await fetchItems();
      } else {
        setLoadError(err instanceof Error ? err.message : 'Failed to claim item');
      }
    }
  }

  async function handleMarkPickedUp(item: DonationItemWithUrl) {
    setConflictMessage(null);
    const snapshot = items;

    setItems((prev) =>
      prev.map((entry) =>
        entry.itemId === item.itemId ? { ...entry, status: 'PICKED_UP' } : entry,
      ),
    );

    try {
      const updated = await updateItemStatus(item.itemId, 'PICKED_UP', authSession?.idToken);
      setItems((prev) =>
        prev.map((entry) => (entry.itemId === updated.itemId ? { ...entry, ...updated } : entry)),
      );
      setInspectedItem(updated);
      recordTransition(updated.itemId, updated.title, item.status, updated.status, shelterName);
    } catch (err) {
      setItems(snapshot);
      setLoadError(err instanceof Error ? err.message : 'Failed to mark item picked up');
    }
  }

  async function handleReleaseClaim(item: DonationItemWithUrl) {
    setConflictMessage(null);
    const snapshot = items;

    setItems((prev) =>
      prev.map((entry) =>
        entry.itemId === item.itemId
          ? { ...entry, status: 'AVAILABLE', claimedByShelter: undefined, claimedAt: undefined }
          : entry,
      ),
    );

    try {
      const updated = await updateItemStatus(item.itemId, 'AVAILABLE', authSession?.idToken);
      setItems((prev) =>
        prev.map((entry) =>
          entry.itemId === updated.itemId
            ? {
                ...entry,
                ...updated,
                claimedByShelter: undefined,
                claimedAt: undefined,
              }
            : entry,
        ),
      );
      setInspectedItem(updated);
      recordTransition(updated.itemId, updated.title, item.status, updated.status, shelterName);
    } catch (err) {
      setItems(snapshot);
      setLoadError(err instanceof Error ? err.message : 'Failed to release claim');
    }
  }

  function handleInspectItem(item: DonationItemWithUrl) {
    setInspectedItem(item);
    if (item.s3Bucket) setActiveBucket(item.s3Bucket);
    setInspectorOpen(true);
  }

  const inspectorSnapshot: InspectorSnapshot = {
    apiBaseUrl: API_BASE_URL,
    activeBucket: inspectedItem?.s3Bucket || activeBucket,
    lastImageKey: inspectedItem?.imageKey || '',
    lastItemId: inspectedItem?.itemId || '',
    lastS3Verified: Boolean(inspectedItem?.s3Verified),
    lastImageSizeBytes: inspectedItem?.imageSizeBytes,
    lastContentType: inspectedItem?.contentType,
    transitions,
  };

  return (
    <div className="relative min-h-screen overflow-x-clip">
      <AlpineBackdrop />
      <SnowfallCanvas enabled={snowEnabled} />

      <div className="relative z-10 flex min-h-screen flex-col">
        <Navbar
          role={role}
          onRoleChange={setRole}
          inspectorOpen={inspectorOpen}
          onToggleInspector={() => setInspectorOpen((prev) => !prev)}
          snowEnabled={snowEnabled}
          onToggleSnow={() => setSnowEnabled((prev) => !prev)}
          authSession={authSession}
          onOpenAuth={() => setAuthModalOpen(true)}
          onSignOut={() => setAuthSession(null)}
          availableCount={availableCount}
        />

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 pb-20 sm:px-6 lg:px-8">
          {loadError && (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#C85A32]/45 bg-[#FAF8F4] px-4 py-3 text-xs text-[#8D3718] shadow-md">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 text-[#C85A32]" />
                <span>{loadError}</span>
              </div>
              <button
                type="button"
                onClick={() => void fetchItems()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#C85A32]/35 px-2.5 py-1 text-xs font-semibold text-[#8D3718] transition hover:bg-[#FDF1EC]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Retry
              </button>
            </div>
          )}

          {loading ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((idx) => (
                <div
                  key={idx}
                  className="h-96 animate-pulse rounded-2xl border border-[#E5E0D5]/60 bg-[#FAF8F4]/75"
                />
              ))}
            </div>
          ) : role === 'DONOR' ? (
            <DonorView
              items={items}
              donorNameDefault={authSession?.email || 'Elena Alvarez'}
              authToken={authSession?.idToken}
              onItemCreated={handleItemCreated}
              onInspectItem={handleInspectItem}
            />
          ) : (
            <ShelterView
              items={items}
              shelterName={shelterName}
              onShelterNameChange={setShelterName}
              onClaim={handleClaim}
              onMarkPickedUp={handleMarkPickedUp}
              onReleaseClaim={handleReleaseClaim}
              onInspectItem={handleInspectItem}
              conflictMessage={conflictMessage}
              onDismissConflict={() => setConflictMessage(null)}
            />
          )}
        </main>
      </div>

      <AwsInspectorDrawer
        open={inspectorOpen}
        onClose={() => setInspectorOpen(false)}
        snapshot={inspectorSnapshot}
      />

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSignedIn={setAuthSession}
      />
    </div>
  );
}
