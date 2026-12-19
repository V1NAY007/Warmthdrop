import { GetObjectCommand } from '@aws-sdk/client-s3';
import { QueryCommand, ScanCommand } from '@aws-sdk/lib-dynamodb';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import type { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import type {
  DonationItem,
  DonationItemWithUrl,
  DonationStatus,
  ItemCategory,
  ListItemsResponse,
} from '../../../shared/types.js';
import { docClient, getItemsTableName, getPhotosBucketName, s3Client } from '../lib/aws.js';
import { jsonResponse } from '../lib/http.js';

const VALID_STATUSES = new Set<DonationStatus>(['AVAILABLE', 'CLAIMED', 'PICKED_UP']);
const VALID_CATEGORIES = new Set<ItemCategory>(['JACKET', 'BLANKET', 'SWEATER', 'THERMALS']);
const GET_URL_TTL_SECONDS = 3600;

export async function handler(event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> {
  const qs = event.queryStringParameters ?? {};
  const statusParam = qs.status?.trim().toUpperCase() as DonationStatus | undefined;
  const categoryParam = qs.category?.trim().toUpperCase() as ItemCategory | undefined;
  const pickupZoneParam = qs.pickupZone?.trim();
  const warmthMinParam = qs.warmthMin ? Number(qs.warmthMin) : undefined;

  if (statusParam && !VALID_STATUSES.has(statusParam)) {
    return jsonResponse(400, { error: 'Invalid status filter' });
  }

  if (categoryParam && !VALID_CATEGORIES.has(categoryParam)) {
    return jsonResponse(400, { error: 'Invalid category filter' });
  }

  if (
    warmthMinParam !== undefined &&
    (!Number.isFinite(warmthMinParam) || warmthMinParam < 1 || warmthMinParam > 5)
  ) {
    return jsonResponse(400, { error: 'warmthMin must be between 1 and 5' });
  }

  const filterClauses: string[] = [];
  const expressionAttributeNames: Record<string, string> = {};
  const expressionAttributeValues: Record<string, unknown> = {};

  if (categoryParam) {
    filterClauses.push('category = :category');
    expressionAttributeValues[':category'] = categoryParam;
  }

  if (pickupZoneParam) {
    filterClauses.push('pickupZone = :pickupZone');
    expressionAttributeValues[':pickupZone'] = pickupZoneParam;
  }

  if (warmthMinParam !== undefined) {
    filterClauses.push('warmthRating >= :warmthMin');
    expressionAttributeValues[':warmthMin'] = warmthMinParam;
  }

  const filterExpression = filterClauses.length > 0 ? filterClauses.join(' AND ') : undefined;

  try {
    let rawItems: DonationItem[];

    if (statusParam) {
      expressionAttributeNames['#status'] = 'status';
      expressionAttributeValues[':status'] = statusParam;

      const result = await docClient.send(
        new QueryCommand({
          TableName: getItemsTableName(),
          IndexName: 'StatusCreatedAtIndex',
          KeyConditionExpression: '#status = :status',
          FilterExpression: filterExpression,
          ExpressionAttributeNames: expressionAttributeNames,
          ExpressionAttributeValues: expressionAttributeValues,
          ScanIndexForward: false,
        }),
      );
      rawItems = (result.Items ?? []) as DonationItem[];
    } else {
      const scanInput: ConstructorParameters<typeof ScanCommand>[0] = {
        TableName: getItemsTableName(),
      };
      if (filterExpression) {
        scanInput.FilterExpression = filterExpression;
        scanInput.ExpressionAttributeValues = expressionAttributeValues;
      }
      const result = await docClient.send(new ScanCommand(scanInput));
      rawItems = ((result.Items ?? []) as DonationItem[]).sort((a, b) =>
        (b.createdAt ?? '').localeCompare(a.createdAt ?? ''),
      );
    }

    const bucket = getPhotosBucketName();
    const items: DonationItemWithUrl[] = await Promise.all(
      rawItems
        .filter((item) => Boolean(item.title && item.createdAt))
        .map(async (item) => {
          const targetBucket = item.s3Bucket || bucket;
          const imageUrl = item.imageKey
            ? await getSignedUrl(
                s3Client,
                new GetObjectCommand({
                  Bucket: targetBucket,
                  Key: item.imageKey,
                }),
                { expiresIn: GET_URL_TTL_SECONDS },
              )
            : '';
          return {
            ...item,
            imageUrl,
          };
        }),
    );

    const payload: ListItemsResponse = { items };
    return jsonResponse(200, payload);
  } catch (err) {
    console.error('Failed to list donation items:', err);
    return jsonResponse(500, { error: 'Failed to list donation items' });
  }
}
