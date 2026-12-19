import type {
  AllowedUploadContentType,
  ApiErrorResponse,
  ClaimItemResponse,
  CreateItemRequest,
  CreateItemResponse,
  DonationItem,
  DonationItemWithUrl,
  DonationStatus,
  GetUploadUrlResponse,
  ItemCategory,
  ListItemsResponse,
  UpdateStatusResponse,
} from '../../../shared/types.js';

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000').replace(
  /\/$/,
  '',
);

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

async function requestJson<T>(path: string, init?: RequestInit, authToken?: string): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((init?.headers as Record<string, string> | undefined) ?? {}),
  };
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
  });

  const text = await response.text();
  const data = text ? (JSON.parse(text) as T | ApiErrorResponse) : ({} as T);

  if (!response.ok) {
    const errPayload = data as ApiErrorResponse;
    throw new ApiError(
      errPayload.error || `Request failed with status ${response.status}`,
      response.status,
      errPayload.code,
    );
  }

  return data as T;
}

export interface ListItemsParams {
  status?: DonationStatus;
  category?: ItemCategory;
  pickupZone?: string;
  warmthMin?: number;
}

export async function listItems(params: ListItemsParams = {}): Promise<DonationItemWithUrl[]> {
  const qs = new URLSearchParams();
  if (params.status) qs.set('status', params.status);
  if (params.category) qs.set('category', params.category);
  if (params.pickupZone) qs.set('pickupZone', params.pickupZone);
  if (params.warmthMin && params.warmthMin > 1) qs.set('warmthMin', String(params.warmthMin));
  const query = qs.toString();
  const data = await requestJson<ListItemsResponse>(`/items${query ? `?${query}` : ''}`);
  return data.items;
}

export async function requestUploadUrl(
  contentType: AllowedUploadContentType,
  authToken?: string,
): Promise<GetUploadUrlResponse> {
  return requestJson<GetUploadUrlResponse>(
    '/upload-url',
    {
      method: 'POST',
      body: JSON.stringify({ contentType }),
    },
    authToken,
  );
}

export function uploadFileToS3(
  uploadUrl: string,
  file: File,
  onProgress: (percent: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', uploadUrl);
    xhr.setRequestHeader('Content-Type', file.type);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress(100);
        resolve();
      } else {
        reject(new ApiError(`S3 upload failed with status ${xhr.status}`, xhr.status));
      }
    };

    xhr.onerror = () => {
      reject(new ApiError('Network error while uploading directly to S3', 0));
    };

    xhr.send(file);
  });
}

export async function createItem(
  payload: CreateItemRequest,
  authToken?: string,
): Promise<DonationItem> {
  const data = await requestJson<CreateItemResponse>(
    '/items',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    authToken,
  );
  return data.item;
}

export async function claimItem(
  itemId: string,
  shelterName: string,
  authToken?: string,
): Promise<DonationItem> {
  const data = await requestJson<ClaimItemResponse>(
    `/items/${encodeURIComponent(itemId)}/claim`,
    {
      method: 'PATCH',
      body: JSON.stringify({ shelterName }),
    },
    authToken,
  );
  return data.item;
}

export async function updateItemStatus(
  itemId: string,
  status: 'PICKED_UP' | 'AVAILABLE',
  authToken?: string,
): Promise<DonationItem> {
  const data = await requestJson<UpdateStatusResponse>(
    `/items/${encodeURIComponent(itemId)}/status`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    },
    authToken,
  );
  return data.item;
}
