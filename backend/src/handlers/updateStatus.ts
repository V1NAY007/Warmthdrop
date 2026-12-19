import { UpdateCommand } from '@aws-sdk/lib-dynamodb';
import type { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import type {
  DonationItem,
  UpdateStatusRequest,
  UpdateStatusResponse,
} from '../../../shared/types.js';
import { docClient, getItemsTableName } from '../lib/aws.js';
import { isConditionalCheckFailed, jsonResponse, parseJsonBody } from '../lib/http.js';

export async function handler(event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> {
  const itemId = event.pathParameters?.itemId?.trim();
  if (!itemId) {
    return jsonResponse(400, { error: 'itemId path parameter is required' });
  }

  const body = parseJsonBody<UpdateStatusRequest>(event.body);
  if (!body || (body.status !== 'PICKED_UP' && body.status !== 'AVAILABLE')) {
    return jsonResponse(400, { error: 'status must be PICKED_UP or AVAILABLE' });
  }

  try {
    const updateExpression =
      body.status === 'AVAILABLE'
        ? 'SET #status = :status REMOVE claimedByShelter, claimedAt'
        : 'SET #status = :status';

    const result = await docClient.send(
      new UpdateCommand({
        TableName: getItemsTableName(),
        Key: { itemId },
        UpdateExpression: updateExpression,
        ConditionExpression: 'attribute_exists(itemId)',
        ExpressionAttributeNames: {
          '#status': 'status',
        },
        ExpressionAttributeValues: {
          ':status': body.status,
        },
        ReturnValues: 'ALL_NEW',
      }),
    );

    const payload: UpdateStatusResponse = {
      item: result.Attributes as DonationItem,
    };
    return jsonResponse(200, payload);
  } catch (err) {
    if (isConditionalCheckFailed(err)) {
      return jsonResponse(404, { error: 'Item not found', code: 'NOT_FOUND' });
    }
    console.error('Failed to update item status:', err);
    return jsonResponse(500, { error: 'Failed to update item status' });
  }
}
