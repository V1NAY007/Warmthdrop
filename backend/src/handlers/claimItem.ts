import { GetCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import type { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import type { ClaimItemRequest, ClaimItemResponse, DonationItem } from '../../../shared/types.js';
import { docClient, getItemsTableName } from '../lib/aws.js';
import { isConditionalCheckFailed, jsonResponse, parseJsonBody } from '../lib/http.js';

export async function handler(event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> {
  const itemId = event.pathParameters?.itemId?.trim();
  if (!itemId) {
    return jsonResponse(400, { error: 'itemId path parameter is required' });
  }

  const body = parseJsonBody<ClaimItemRequest>(event.body);
  const shelterName = body?.shelterName?.trim();
  if (!shelterName) {
    return jsonResponse(400, { error: 'shelterName is required' });
  }

  const claimedAt = new Date().toISOString();

  try {
    const result = await docClient.send(
      new UpdateCommand({
        TableName: getItemsTableName(),
        Key: { itemId },
        UpdateExpression:
          'SET #status = :claimed, claimedByShelter = :shelterName, claimedAt = :claimedAt',
        ConditionExpression: '#status = :available',
        ExpressionAttributeNames: {
          '#status': 'status',
        },
        ExpressionAttributeValues: {
          ':available': 'AVAILABLE',
          ':claimed': 'CLAIMED',
          ':shelterName': shelterName,
          ':claimedAt': claimedAt,
        },
        ReturnValues: 'ALL_NEW',
      }),
    );

    const payload: ClaimItemResponse = {
      item: result.Attributes as DonationItem,
    };
    return jsonResponse(200, payload);
  } catch (err) {
    if (isConditionalCheckFailed(err)) {
      const existing = await docClient.send(
        new GetCommand({
          TableName: getItemsTableName(),
          Key: { itemId },
        }),
      );
      if (!existing.Item) {
        return jsonResponse(404, { error: 'Item not found', code: 'NOT_FOUND' });
      }
      return jsonResponse(409, {
        error: `Item is already ${existing.Item.status}${existing.Item.claimedByShelter ? ` by ${existing.Item.claimedByShelter}` : ''}`,
        code: 'ALREADY_CLAIMED',
      });
    }

    console.error('Failed to claim item:', err);
    return jsonResponse(500, { error: 'Failed to claim item' });
  }
}
