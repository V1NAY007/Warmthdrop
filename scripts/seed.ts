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
  bgStart: string;
  bgEnd: string;
  accent: string;
  garmentColor: string;
}

const SEED_ITEMS: SeedListing[] = [
  {
    itemId: '11111111-1111-4111-8111-111111111101',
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
    bgStart: '#0f172a',
    bgEnd: '#1e3a5f',
    accent: '#f59e0b',
    garmentColor: '#38bdf8',
  },
  {
    itemId: '11111111-1111-4111-8111-111111111102',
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
    bgStart: '#1e293b',
    bgEnd: '#334155',
    accent: '#fbbf24',
    garmentColor: '#cbd5e1',
  },
  {
    itemId: '11111111-1111-4111-8111-111111111103',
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
    bgStart: '#172554',
    bgEnd: '#1e3a8a',
    accent: '#f59e0b',
    garmentColor: '#e2e8f0',
  },
  {
    itemId: '11111111-1111-4111-8111-111111111104',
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
    bgStart: '#0c4a6e',
    bgEnd: '#155e75',
    accent: '#fcd34d',
    garmentColor: '#bae6fd',
  },
  {
    itemId: '11111111-1111-4111-8111-111111111105',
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
    bgStart: '#1f2937',
    bgEnd: '#374151',
    accent: '#f59e0b',
    garmentColor: '#93c5fd',
  },
  {
    itemId: '11111111-1111-4111-8111-111111111106',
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
    bgStart: '#1e1b4b',
    bgEnd: '#312e81',
    accent: '#fbbf24',
    garmentColor: '#7dd3fc',
  },
  {
    itemId: '11111111-1111-4111-8111-111111111107',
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
    bgStart: '#0f172a',
    bgEnd: '#1e293b',
    accent: '#f59e0b',
    garmentColor: '#e0f2fe',
  },
  {
    itemId: '11111111-1111-4111-8111-111111111108',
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
    bgStart: '#164e63',
    bgEnd: '#0f172a',
    accent: '#fbbf24',
    garmentColor: '#f1f5f9',
  },
];

function renderGarmentPath(item: SeedListing): string {
  switch (item.category) {
    case 'JACKET':
      return `
        <path d="M235 128 L272 110 L328 110 L365 128 L412 195 L372 220 L345 182 L345 305 L255 305 L255 182 L228 220 L188 195 Z"
              fill="${item.garmentColor}" fill-opacity="0.92" stroke="#f8fafc" stroke-width="4" stroke-linejoin="round"/>
        <line x1="300" y1="128" x2="300" y2="305" stroke="${item.bgStart}" stroke-width="4" stroke-dasharray="8 5"/>
        <path d="M272 110 Q300 142 328 110" fill="none" stroke="${item.accent}" stroke-width="5" stroke-linecap="round"/>
        <rect x="268" y="232" width="22" height="8" rx="4" fill="${item.bgStart}" fill-opacity="0.45"/>
        <rect x="310" y="232" width="22" height="8" rx="4" fill="${item.bgStart}" fill-opacity="0.45"/>
      `;
    case 'BLANKET':
      return `
        <rect x="195" y="135" width="210" height="145" rx="18" fill="${item.garmentColor}" fill-opacity="0.9" stroke="#f8fafc" stroke-width="4"/>
        <path d="M195 190 Q245 170 300 190 T405 190" fill="none" stroke="${item.bgStart}" stroke-opacity="0.35" stroke-width="5"/>
        <path d="M195 230 Q245 210 300 230 T405 230" fill="none" stroke="${item.accent}" stroke-width="5"/>
        <rect x="195" y="255" width="210" height="25" rx="10" fill="#f8fafc" fill-opacity="0.28"/>
        <path d="M210 280 L210 300 M235 280 L235 300 M260 280 L260 300 M285 280 L285 300 M310 280 L310 300 M335 280 L335 300 M360 280 L360 300 M385 280 L385 300"
              stroke="${item.garmentColor}" stroke-width="4" stroke-linecap="round"/>
      `;
    case 'SWEATER':
      return `
        <path d="M238 132 L274 114 Q300 132 326 114 L362 132 L408 214 L372 232 L346 184 L346 296 L254 296 L254 184 L228 232 L192 214 Z"
              fill="${item.garmentColor}" fill-opacity="0.92" stroke="#f8fafc" stroke-width="4" stroke-linejoin="round"/>
        <path d="M276 146 L276 286 M300 150 L300 286 M324 146 L324 286"
              stroke="${item.bgStart}" stroke-opacity="0.25" stroke-width="5" stroke-dasharray="10 8" stroke-linecap="round"/>
        <rect x="254" y="278" width="92" height="18" rx="4" fill="${item.accent}" fill-opacity="0.8"/>
      `;
    case 'THERMALS':
      return `
        <path d="M225 130 L268 122 L288 148 L288 292 L248 292 L248 212 L225 212 Z"
              fill="${item.garmentColor}" fill-opacity="0.92" stroke="#f8fafc" stroke-width="4" stroke-linejoin="round"/>
        <path d="M312 132 L378 132 L378 292 L350 292 L345 206 L340 292 L312 292 Z"
              fill="${item.garmentColor}" fill-opacity="0.82" stroke="#f8fafc" stroke-width="4" stroke-linejoin="round"/>
        <circle cx="268" cy="176" r="6" fill="${item.accent}"/>
        <circle cx="345" cy="166" r="6" fill="${item.accent}"/>
      `;
  }
}

function buildSvg(item: SeedListing): string {
  const safeTitle = item.title.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const pips = Array.from({ length: 5 }, (_, idx) => {
    const filled = idx < item.warmthRating;
    return `<circle cx="${38 + idx * 18}" cy="356" r="5.5" fill="${filled ? item.accent : '#475569'}" />`;
  }).join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400" role="img" aria-label="${safeTitle}">
  <defs>
    <linearGradient id="bg-${item.itemId}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${item.bgStart}"/>
      <stop offset="100%" stop-color="${item.bgEnd}"/>
    </linearGradient>
    <radialGradient id="glow-${item.itemId}" cx="50%" cy="42%" r="48%">
      <stop offset="0%" stop-color="${item.accent}" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="${item.accent}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="600" height="400" fill="url(#bg-${item.itemId})"/>
  <rect width="600" height="400" fill="url(#glow-${item.itemId})"/>
  <g opacity="0.22" fill="#e2e8f0">
    <circle cx="64" cy="68" r="3"/>
    <circle cx="118" cy="112" r="2"/>
    <circle cx="520" cy="74" r="3.5"/>
    <circle cx="468" cy="130" r="2"/>
    <circle cx="88" cy="260" r="2.5"/>
    <circle cx="536" cy="248" r="3"/>
  </g>
  <rect x="28" y="24" width="118" height="30" rx="15" fill="#0f172a" fill-opacity="0.55" stroke="#94a3b8" stroke-opacity="0.35"/>
  <text x="87" y="44" text-anchor="middle" fill="#e2e8f0" font-family="ui-sans-serif, system-ui, sans-serif" font-size="12" font-weight="700" letter-spacing="1.2">${item.category}</text>
  <rect x="466" y="24" width="106" height="30" rx="15" fill="${item.accent}" fill-opacity="0.18" stroke="${item.accent}" stroke-opacity="0.65"/>
  <text x="519" y="44" text-anchor="middle" fill="${item.accent}" font-family="ui-sans-serif, system-ui, sans-serif" font-size="12" font-weight="700">SIZE ${item.size}</text>
  ${renderGarmentPath(item)}
  <g>
    ${pips}
    <text x="136" y="361" fill="#cbd5e1" font-family="ui-sans-serif, system-ui, sans-serif" font-size="13" font-weight="600">Warmth ${item.warmthRating}/5</text>
    <text x="568" y="361" text-anchor="end" fill="#94a3b8" font-family="ui-sans-serif, system-ui, sans-serif" font-size="12">${item.pickupZone}</text>
  </g>
</svg>`;
}

async function seed(): Promise<void> {
  console.log(
    `Seeding ${SEED_ITEMS.length} winter gear listings into s3://${bucketName} and DynamoDB table ${tableName} (${endpoint ? `LocalStack ${endpoint}` : `AWS ${region}`})`,
  );

  const now = Date.now();

  for (const item of SEED_ITEMS) {
    const imageKey = `uploads/${item.itemId}.svg`;
    const svg = buildSvg(item);
    const body = Buffer.from(svg, 'utf-8');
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
        ContentType: 'image/svg+xml',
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
      ':contentType': 'image/svg+xml',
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

    console.log(`  [${item.status}] ${item.title} -> s3://${bucketName}/${imageKey} (${body.byteLength} B)`);
  }

  console.log('Seeding complete.');
}

seed().catch((err) => {
  console.error('Seed script failed:', err);
  process.exit(1);
});
