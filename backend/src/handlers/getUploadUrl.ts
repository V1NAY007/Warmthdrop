import { randomUUID } from 'node:crypto';
import { PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import type { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import type {
  AllowedUploadContentType,
  GetUploadUrlRequest,
  GetUploadUrlResponse,
} from '../../../shared/types.js';
import { getPhotosBucketName, s3Client } from '../lib/aws.js';
import { jsonResponse, parseJsonBody } from '../lib/http.js';

const EXTENSION_BY_CONTENT_TYPE: Record<AllowedUploadContentType, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const UPLOAD_URL_TTL_SECONDS = 900;

export async function handler(event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> {
  const body = parseJsonBody<GetUploadUrlRequest>(event.body);
  if (!body || !body.contentType) {
    return jsonResponse(400, { error: 'contentType is required' });
  }

  const ext = EXTENSION_BY_CONTENT_TYPE[body.contentType];
  if (!ext) {
    return jsonResponse(400, {
      error: 'Unsupported contentType. Allowed values: image/jpeg, image/png, image/webp',
    });
  }

  try {
    const itemId = randomUUID();
    const bucket = getPhotosBucketName();
    const imageKey = `uploads/${itemId}.${ext}`;

    const command = new PutObjectCommand({
      Bucket: bucket,
      Key: imageKey,
      ContentType: body.contentType,
    });

    const uploadUrl = await getSignedUrl(s3Client, command, {
      expiresIn: UPLOAD_URL_TTL_SECONDS,
    });

    const payload: GetUploadUrlResponse = {
      itemId,
      imageKey,
      uploadUrl,
      bucket,
    };

    return jsonResponse(200, payload);
  } catch (err) {
    console.error('Failed to generate pre-signed upload URL:', err);
    return jsonResponse(500, { error: 'Failed to generate upload URL' });
  }
}
