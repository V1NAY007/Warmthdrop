import { UpdateCommand } from '@aws-sdk/lib-dynamodb';
import type { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import type {
  CreateItemRequest,
  CreateItemResponse,
  DonationItem,
  ItemCategory,
  ItemCondition,
  ItemSize,
  WarmthRating,
} from '../../../shared/types.js';
import { docClient, getItemsTableName } from '../lib/aws.js';
import { jsonResponse, parseJsonBody } from '../lib/http.js';

const VALID_CATEGORIES = new Set<ItemCategory>(['JACKET', 'BLANKET', 'SWEATER', 'THERMALS']);
const VALID_SIZES = new Set<ItemSize>(['XS', 'S', 'M', 'L', 'XL', 'ONE_SIZE']);
const VALID_CONDITIONS = new Set<ItemCondition>(['NEW', 'LIKE_NEW', 'GOOD']);

function isWarmthRating(value: unknown): value is WarmthRating {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 5;
}

export async function handler(event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> {
  const body = parseJsonBody<CreateItemRequest>(event.body);
  if (!body) {
    return jsonResponse(400, { error: 'Invalid JSON body' });
  }

  const itemId = body.itemId?.trim();
  const imageKey = body.imageKey?.trim();
  const title = body.title?.trim();
  const pickupZone = body.pickupZone?.trim();
  const donorName = body.donorName?.trim();
  const notes = body.notes?.trim();

  if (!itemId || !imageKey || !title || !pickupZone || !donorName) {
    return jsonResponse(400, {
      error: 'itemId, imageKey, title, pickupZone, and donorName are required',
    });
  }

  if (!imageKey.startsWith('uploads/') || imageKey.includes('..')) {
    return jsonResponse(400, { error: 'imageKey must reside under uploads/' });
  }

  if (!VALID_CATEGORIES.has(body.category)) {
    return jsonResponse(400, { error: 'Invalid category' });
  }

  if (!VALID_SIZES.has(body.size)) {
    return jsonResponse(400, { error: 'Invalid size' });
  }

  if (!VALID_CONDITIONS.has(body.condition)) {
    return jsonResponse(400, { error: 'Invalid condition' });
  }

  if (!isWarmthRating(body.warmthRating)) {
    return jsonResponse(400, { error: 'warmthRating must be an integer between 1 and 5' });
  }

  const createdAt = new Date().toISOString();

  const expressionAttributeNames: Record<string, string> = {
    '#status': 'status',
    '#size': 'size',
    '#condition': 'condition',
  };

  const expressionAttributeValues: Record<string, unknown> = {
    ':available': 'AVAILABLE',
    ':createdAt': createdAt,
    ':title': title,
    ':category': body.category,
    ':size': body.size,
    ':warmthRating': body.warmthRating,
    ':condition': body.condition,
    ':pickupZone': pickupZone,
    ':donorName': donorName,
    ':imageKey': imageKey,
    ':false': false,
  };

  const setClauses = [
    '#status = if_not_exists(#status, :available)',
    'createdAt = if_not_exists(createdAt, :createdAt)',
    'title = :title',
    'category = :category',
    '#size = :size',
    'warmthRating = :warmthRating',
    '#condition = :condition',
    'pickupZone = :pickupZone',
    'donorName = :donorName',
    'imageKey = :imageKey',
    's3Verified = if_not_exists(s3Verified, :false)',
  ];

  if (notes) {
    setClauses.push('notes = :notes');
    expressionAttributeValues[':notes'] = notes;
  }

  try {
    const result = await docClient.send(
      new UpdateCommand({
        TableName: getItemsTableName(),
        Key: { itemId },
        UpdateExpression: `SET ${setClauses.join(', ')}`,
        ExpressionAttributeNames: expressionAttributeNames,
        ExpressionAttributeValues: expressionAttributeValues,
        ReturnValues: 'ALL_NEW',
      }),
    );

    const payload: CreateItemResponse = {
      item: result.Attributes as DonationItem,
    };

    return jsonResponse(201, payload);
  } catch (err) {
    console.error('Failed to create donation item:', err);
    return jsonResponse(500, { error: 'Failed to create donation item' });
  }
}
