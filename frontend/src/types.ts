import type { DonationStatus } from '../../shared/types.js';

export type DemoRole = 'DONOR' | 'SHELTER';

export interface StatusTransitionLog {
  id: string;
  itemId: string;
  title: string;
  fromStatus: DonationStatus | 'NEW';
  toStatus: DonationStatus;
  timestamp: string;
  actor: string;
}

export interface InspectorSnapshot {
  apiBaseUrl: string;
  activeBucket: string;
  lastImageKey: string;
  lastItemId: string;
  lastS3Verified: boolean;
  lastImageSizeBytes?: number;
  lastContentType?: string;
  transitions: StatusTransitionLog[];
}
