import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { DynamoDBDocumentClient, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import type {
  DonationStatus,
  ItemCategory,
  ItemCondition,
  ItemSize,
  WarmthRating,
} from '../shared/types.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ASSETS_DIR = join(__dirname, 'seed-assets');

const region = process.env.AWS_REGION || process.env.AWS_DEFAULT_REGION || 'us-east-1';
const endpoint = process.env.AWS_ENDPOINT_URL?.trim() || undefined;
const bucketName = process.env.PHOTOS_BUCKET || 'warmthdrop-photos-local';
const tableName = process.env.ITEMS_TABLE || 'WarmthDropItems';

const localConfig = endpoint
  ? {
      endpoint,
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID || 'test',
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || 'test',
      },
    }
  : {};

const s3 = new S3Client({
  region,
  ...localConfig,
  ...(endpoint ? { forcePathStyle: true } : {}),
  requestChecksumCalculation: 'WHEN_REQUIRED',
  responseChecksumValidation: 'WHEN_REQUIRED',
});

const docClient = DynamoDBDocumentClient.from(
  new DynamoDBClient({
    region,
    ...localConfig,
  }),
  {
    marshallOptions: {
      removeUndefinedValues: true,
    },
  },
);

interface SeedListing {
  itemId: string;
  assetFile: string;
  title: string;
  category: ItemCategory;
  size: ItemSize;
  warmthRating: WarmthRating;
  condition: ItemCondition;
  pickupZone: string;
  donorName: string;
  notes: string;
  status: DonationStatus;
  claimedByShelter?: string;
  hoursAgo: number;
}

const SEED_ITEMS: SeedListing[] = [
  {
    itemId: '11111111-1111-4111-8111-111111111101',
    assetFile: 'arctic-parka.jpg',
    title: 'Arctic Down Winter Parka',
    category: 'JACKET',
    size: 'L',
    warmthRating: 5,
    condition: 'LIKE_NEW',
    pickupZone: 'Downtown Core',
    donorName: 'Elena Alvarez',
    notes: 'Insulated hood with storm cuffs; freshly laundered.',
    status: 'AVAILABLE',
    hoursAgo: 2,
  },
  {
    itemId: '11111111-1111-4111-8111-111111111102',
    assetFile: 'merino-blanket.jpg',
    title: 'Heavy Merino Wool Blanket',
    category: 'BLANKET',
    size: 'ONE_SIZE',
    warmthRating: 5,
    condition: 'NEW',
    pickupZone: 'Northgate Commons',
    donorName: 'Marcus Chen',
    notes: 'Full-size twin wool weave, sealed in breathable storage bag.',
    status: 'AVAILABLE',
    hoursAgo: 5,
  },
  {
    itemId: '11111111-1111-4111-8111-111111111103',
    assetFile: 'cable-sweater.jpg',
    title: 'Cable-Knit Fisherman Sweater',
    category: 'SWEATER',
    size: 'M',
    warmthRating: 4,
    condition: 'GOOD',
    pickupZone: 'Riverfront District',
    donorName: 'Priya Patel',
    notes: '100% lambswool, soft collar, zero pilling.',
    status: 'AVAILABLE',
    hoursAgo: 9,
  },
  {
    itemId: '11111111-1111-4111-8111-111111111104',
    assetFile: 'thermal-kit.jpg',
    title: 'Sub-Zero Thermal Base Layer Kit',
    category: 'THERMALS',
    size: 'XL',
    warmthRating: 4,
    condition: 'NEW',
    pickupZone: 'Westside Heights',
    donorName: 'Devon Brooks',
    notes: 'Includes moisture-wicking top, bottoms, and two pairs of wool socks.',
    status: 'AVAILABLE',
    hoursAgo: 14,
  },
  {
    itemId: '11111111-1111-4111-8111-111111111105',
    assetFile: 'quilted-blanket.jpg',
    title: 'Fleece-Lined Quilted Blanket Set',
    category: 'BLANKET',
    size: 'ONE_SIZE',
    warmthRating: 4,
    condition: 'LIKE_NEW',
    pickupZone: 'East Market',
    donorName: 'Hannah Kim',
    notes: 'Two matching weather-resistant fleece blankets ready for porch pickup.',
    status: 'AVAILABLE',
    hoursAgo: 20,
  },
  {
    itemId: '11111111-1111-4111-8111-111111111106',
    assetFile: 'ski-shell.jpg',
    title: 'Insulated Ski Shell Jacket',
    category: 'JACKET',
    size: 'M',
    warmthRating: 5,
    condition: 'GOOD',
    pickupZone: 'Downtown Core',
    donorName: 'Samir Haddad',
    notes: 'Waterproof outer shell with removable fleece liner.',
    status: 'CLAIMED',
    claimedByShelter: 'Harbor Street Warming Center',
    hoursAgo: 28,
  },
  {
    itemId: '11111111-1111-4111-8111-111111111107',
    assetFile: 'alpaca-pullover.jpg',
    title: 'Chunky Alpaca Crewneck Pullover',
    category: 'SWEATER',
    size: 'L',
    warmthRating: 3,
    condition: 'LIKE_NEW',
    pickupZone: 'Northgate Commons',
    donorName: 'Claire Osei',
    notes: 'Lightweight yet very warm; ideal for layering.',
    status: 'CLAIMED',
    claimedByShelter: 'Maple Avenue Family Shelter',
    hoursAgo: 36,
  },
  {
    itemId: '11111111-1111-4111-8111-111111111108',
    assetFile: 'thermal-gloves.jpg',
    title: 'Adult Thermal Gloves & Neck Gaiter Pack',
    category: 'THERMALS',
    size: 'ONE_SIZE',
    warmthRating: 3,
    condition: 'NEW',
    pickupZone: 'Riverfront District',
    donorName: 'Noah Lindqvist',
    notes: 'Four pairs of insulated windproof gloves plus fleece gaiters.',
    status: 'PICKED_UP',
    claimedByShelter: 'Cedar Creek Night Refuge',
    hoursAgo: 52,
  },
];

async function seed(): Promise<void> {
  console.log(
    `Seeding ${SEED_ITEMS.length} winter gear listings into s3://${bucketName} and DynamoDB table ${tableName} (${endpoint ? `LocalStack ${endpoint}` : `AWS ${region}`})`,
  );

  const now = Date.now();

  for (const item of SEED_ITEMS) {
    const imageKey = `uploads/${item.itemId}.jpg`;
    const body = await readFile(join(ASSETS_DIR, item.assetFile));
    const createdAt = new Date(now - item.hoursAgo * 60 * 60 * 1000).toISOString();
    const claimedAt =
      item.status === 'CLAIMED' || item.status === 'PICKED_UP'
        ? new Date(now - Math.max(1, item.hoursAgo - 2) * 60 * 60 * 1000).toISOString()
        : undefined;

    await s3.send(
      new PutObjectCommand({
        Bucket: bucketName,
        Key: imageKey,
        Body: body,
        ContentType: 'image/jpeg',
      }),
    );

    const setClauses = [
      '#status = :status',
      'createdAt = :createdAt',
      'title = :title',
      'category = :category',
      '#size = :size',
      'warmthRating = :warmthRating',
      '#condition = :condition',
      'pickupZone = :pickupZone',
      'donorName = :donorName',
      'notes = :notes',
      'imageKey = :imageKey',
      's3Verified = :true',
      's3Bucket = :bucket',
      'imageSizeBytes = :imageSizeBytes',
      'contentType = :contentType',
    ];

    const values: Record<string, unknown> = {
      ':status': item.status,
      ':createdAt': createdAt,
      ':title': item.title,
      ':category': item.category,
      ':size': item.size,
      ':warmthRating': item.warmthRating,
      ':condition': item.condition,
      ':pickupZone': item.pickupZone,
      ':donorName': item.donorName,
      ':notes': item.notes,
      ':imageKey': imageKey,
      ':true': true,
      ':bucket': bucketName,
      ':imageSizeBytes': body.byteLength,
      ':contentType': 'image/jpeg',
    };

    const removeClauses: string[] = [];
    if (item.claimedByShelter && claimedAt) {
      setClauses.push('claimedByShelter = :claimedByShelter', 'claimedAt = :claimedAt');
      values[':claimedByShelter'] = item.claimedByShelter;
      values[':claimedAt'] = claimedAt;
    } else {
      removeClauses.push('claimedByShelter', 'claimedAt');
    }

    const updateExpression = `SET ${setClauses.join(', ')}${removeClauses.length > 0 ? ` REMOVE ${removeClauses.join(', ')}` : ''}`;

    await docClient.send(
      new UpdateCommand({
        TableName: tableName,
        Key: { itemId: item.itemId },
        UpdateExpression: updateExpression,
        ExpressionAttributeNames: {
          '#status': 'status',
          '#size': 'size',
          '#condition': 'condition',
        },
        ExpressionAttributeValues: values,
      }),
    );

    console.log(
      `  [${item.status}] ${item.title} -> s3://${bucketName}/${imageKey} (${body.byteLength} B)`,
    );
  }

  console.log('Seeding complete.');
}

seed().catch((err) => {
  console.error('Seed script failed:', err);
  process.exit(1);
});
