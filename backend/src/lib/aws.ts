import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { S3Client } from '@aws-sdk/client-s3';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';

const region = process.env.AWS_REGION || process.env.AWS_DEFAULT_REGION || 'us-east-1';
const endpoint = process.env.AWS_ENDPOINT_URL?.trim() || undefined;

const localConfig = endpoint
  ? {
      endpoint,
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID || 'test',
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || 'test',
      },
    }
  : {};

export const isLocalAws = Boolean(endpoint);

export const s3Client = new S3Client({
  region,
  ...localConfig,
  ...(endpoint ? { forcePathStyle: true } : {}),
  requestChecksumCalculation: 'WHEN_REQUIRED',
  responseChecksumValidation: 'WHEN_REQUIRED',
});

const dynamoClient = new DynamoDBClient({
  region,
  ...localConfig,
});

export const docClient = DynamoDBDocumentClient.from(dynamoClient, {
  marshallOptions: {
    removeUndefinedValues: true,
  },
});

export function getItemsTableName(): string {
  return process.env.ITEMS_TABLE || 'WarmthDropItems';
}

export function getPhotosBucketName(): string {
  return process.env.PHOTOS_BUCKET || 'warmthdrop-photos-local';
}

export function getAwsRegion(): string {
  return region;
}

export function getAwsEndpointUrl(): string | undefined {
  return endpoint;
}
