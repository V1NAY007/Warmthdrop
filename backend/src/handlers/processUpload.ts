import { HeadObjectCommand } from '@aws-sdk/client-s3';
import { UpdateCommand } from '@aws-sdk/lib-dynamodb';
import type { S3Event } from 'aws-lambda';
import type { DonationItem } from '../../../shared/types.js';
import { docClient, getItemsTableName, s3Client } from '../lib/aws.js';

const UPLOAD_KEY_PATTERN = /^uploads\/([^/]+)\.[^/.]+$/;

export function extractItemIdFromKey(imageKey: string): string | null {
  const match = UPLOAD_KEY_PATTERN.exec(imageKey);
  return match ? match[1] : null;
}

export async function verifyUploadedObject(
  bucket: string,
  imageKey: string,
  fallbackSizeBytes?: number,
): Promise<DonationItem | null> {
  const itemId = extractItemIdFromKey(imageKey);
  if (!itemId) {
    console.warn('Skipping S3 object with unexpected key format:', imageKey);
    return null;
  }

  const head = await s3Client.send(
    new HeadObjectCommand({
      Bucket: bucket,
      Key: imageKey,
    }),
  );

  const imageSizeBytes = head.ContentLength ?? fallbackSizeBytes ?? 0;
  const contentType = head.ContentType ?? 'application/octet-stream';

  const result = await docClient.send(
    new UpdateCommand({
      TableName: getItemsTableName(),
      Key: { itemId },
      UpdateExpression:
        'SET s3Verified = :true, s3Bucket = :bucket, imageKey = :imageKey, imageSizeBytes = :size, contentType = :contentType',
      ExpressionAttributeValues: {
        ':true': true,
        ':bucket': bucket,
        ':imageKey': imageKey,
        ':size': imageSizeBytes,
        ':contentType': contentType,
      },
      ReturnValues: 'ALL_NEW',
    }),
  );

  return result.Attributes as DonationItem;
}

export async function handler(event: S3Event): Promise<void> {
  for (const record of event.Records) {
    const bucket = record.s3.bucket.name;
    const imageKey = decodeURIComponent(record.s3.object.key.replace(/\+/g, ' '));
    try {
      await verifyUploadedObject(bucket, imageKey, record.s3.object.size);
    } catch (err) {
      console.error(`Failed to verify uploaded S3 object s3://${bucket}/${imageKey}:`, err);
      throw err;
    }
  }
}
