export type DonationStatus = 'AVAILABLE' | 'CLAIMED' | 'PICKED_UP';

export type ItemCategory = 'JACKET' | 'BLANKET' | 'SWEATER' | 'THERMALS';

export type ItemSize = 'XS' | 'S' | 'M' | 'L' | 'XL' | 'ONE_SIZE';

export type ItemCondition = 'NEW' | 'LIKE_NEW' | 'GOOD';

export type WarmthRating = 1 | 2 | 3 | 4 | 5;

export type AllowedUploadContentType = 'image/jpeg' | 'image/png' | 'image/webp';

export interface DonationItem {
  itemId: string;
  status: DonationStatus;
  createdAt: string;
  title: string;
  category: ItemCategory;
  size: ItemSize;
  warmthRating: WarmthRating;
  condition: ItemCondition;
  pickupZone: string;
  donorName: string;
  notes?: string;
  imageKey: string;
  s3Verified: boolean;
  s3Bucket?: string;
  imageSizeBytes?: number;
  contentType?: string;
  claimedByShelter?: string;
  claimedAt?: string;
}

export interface DonationItemWithUrl extends DonationItem {
  imageUrl: string;
}

export interface GetUploadUrlRequest {
  contentType: AllowedUploadContentType;
}

export interface GetUploadUrlResponse {
  itemId: string;
  imageKey: string;
  uploadUrl: string;
  bucket: string;
}

export interface CreateItemRequest {
  itemId: string;
  imageKey: string;
  title: string;
  category: ItemCategory;
  size: ItemSize;
  warmthRating: WarmthRating;
  condition: ItemCondition;
  pickupZone: string;
  donorName: string;
  notes?: string;
}

export interface CreateItemResponse {
  item: DonationItem;
}

export interface ListItemsQuery {
  status?: DonationStatus;
  category?: ItemCategory;
  pickupZone?: string;
  warmthMin?: number;
}

export interface ListItemsResponse {
  items: DonationItemWithUrl[];
}

export interface ClaimItemRequest {
  shelterName: string;
}

export interface ClaimItemResponse {
  item: DonationItem;
}

export interface UpdateStatusRequest {
  status: 'PICKED_UP' | 'AVAILABLE';
}

export interface UpdateStatusResponse {
  item: DonationItem;
}

export interface ApiErrorResponse {
  error: string;
  code?: string;
}

export const ITEM_CATEGORIES: readonly ItemCategory[] = [
  'JACKET',
  'BLANKET',
  'SWEATER',
  'THERMALS',
] as const;

export const ITEM_SIZES: readonly ItemSize[] = [
  'XS',
  'S',
  'M',
  'L',
  'XL',
  'ONE_SIZE',
] as const;

export const ITEM_CONDITIONS: readonly ItemCondition[] = [
  'NEW',
  'LIKE_NEW',
  'GOOD',
] as const;

export const ALLOWED_UPLOAD_CONTENT_TYPES: readonly AllowedUploadContentType[] = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export const PICKUP_ZONES: readonly string[] = [
  'Downtown Core',
  'Northgate Commons',
  'Riverfront District',
  'Westside Heights',
  'East Market',
] as const;
