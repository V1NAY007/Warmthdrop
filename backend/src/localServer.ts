import cors from 'cors';
import express, { type Request, type Response } from 'express';
import type { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import { handler as claimItemHandler } from './handlers/claimItem.js';
import { handler as createItemHandler } from './handlers/createItem.js';
import { handler as getUploadUrlHandler } from './handlers/getUploadUrl.js';
import { handler as listItemsHandler } from './handlers/listItems.js';
import { verifyUploadedObject } from './handlers/processUpload.js';
import { handler as updateStatusHandler } from './handlers/updateStatus.js';
import {
  getAwsEndpointUrl,
  getAwsRegion,
  getItemsTableName,
  getPhotosBucketName,
  isLocalAws,
} from './lib/aws.js';

const PORT = Number(process.env.PORT || 4000);
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || '*';

const app = express();
app.use(cors({ origin: ALLOWED_ORIGIN }));
app.use(express.json({ limit: '1mb' }));

function toApiGatewayEvent(req: Request): APIGatewayProxyEventV2 {
  const queryStringParameters: Record<string, string> = {};
  for (const [key, value] of Object.entries(req.query)) {
    if (typeof value === 'string') {
      queryStringParameters[key] = value;
    } else if (Array.isArray(value) && typeof value[0] === 'string') {
      queryStringParameters[key] = value[0];
    }
  }

  const headers: Record<string, string> = {};
  for (const [key, value] of Object.entries(req.headers)) {
    if (typeof value === 'string') {
      headers[key] = value;
    } else if (Array.isArray(value)) {
      headers[key] = value.join(', ');
    }
  }

  return {
    version: '2.0',
    routeKey: `${req.method} ${req.route?.path ?? req.path}`,
    rawPath: req.path,
    rawQueryString: new URLSearchParams(queryStringParameters).toString(),
    headers,
    queryStringParameters:
      Object.keys(queryStringParameters).length > 0 ? queryStringParameters : undefined,
    pathParameters:
      Object.keys(req.params).length > 0 ? (req.params as Record<string, string>) : undefined,
    body: req.body && Object.keys(req.body).length > 0 ? JSON.stringify(req.body) : undefined,
    isBase64Encoded: false,
    requestContext: {
      accountId: '000000000000',
      apiId: 'local-api',
      domainName: req.hostname,
      domainPrefix: 'local',
      http: {
        method: req.method,
        path: req.path,
        protocol: 'HTTP/1.1',
        sourceIp: req.ip ?? '127.0.0.1',
        userAgent: req.get('user-agent') ?? 'local-dev',
      },
      requestId: `req-${Date.now()}`,
      routeKey: `${req.method} ${req.route?.path ?? req.path}`,
      stage: 'local',
      time: new Date().toISOString(),
      timeEpoch: Date.now(),
    },
  };
}

function sendLambdaResult(res: Response, result: APIGatewayProxyResultV2): void {
  if (typeof result === 'string') {
    res.status(200).send(result);
    return;
  }
  const statusCode = result.statusCode ?? 200;
  if (result.headers) {
    for (const [key, value] of Object.entries(result.headers)) {
      if (value !== undefined) {
        res.setHeader(key, String(value));
      }
    }
  }
  res.status(statusCode).send(result.body ?? '');
}

app.get('/health', (_req, res) => {
  res.json({
    ok: true,
    mode: isLocalAws ? 'localstack' : 'aws',
    region: getAwsRegion(),
    endpoint: getAwsEndpointUrl() ?? null,
    bucket: getPhotosBucketName(),
    table: getItemsTableName(),
  });
});

app.post('/upload-url', async (req, res) => {
  const result = await getUploadUrlHandler(toApiGatewayEvent(req));
  sendLambdaResult(res, result);
});

app.post('/items', async (req, res) => {
  const result = await createItemHandler(toApiGatewayEvent(req));

  if (
    isLocalAws &&
    typeof result !== 'string' &&
    result.statusCode !== undefined &&
    result.statusCode >= 200 &&
    result.statusCode < 300 &&
    result.body
  ) {
    try {
      const parsed = JSON.parse(result.body) as { item?: { imageKey?: string } };
      const imageKey = parsed.item?.imageKey;
      if (imageKey) {
        const verified = await verifyUploadedObject(getPhotosBucketName(), imageKey);
        if (verified) {
          sendLambdaResult(res, {
            ...result,
            body: JSON.stringify({ item: verified }),
          });
          return;
        }
      }
    } catch (err) {
      console.warn('Local S3 verification skipped or failed:', err);
    }
  }

  sendLambdaResult(res, result);
});

app.get('/items', async (req, res) => {
  const result = await listItemsHandler(toApiGatewayEvent(req));
  sendLambdaResult(res, result);
});

app.patch('/items/:itemId/claim', async (req, res) => {
  const result = await claimItemHandler(toApiGatewayEvent(req));
  sendLambdaResult(res, result);
});

app.patch('/items/:itemId/status', async (req, res) => {
  const result = await updateStatusHandler(toApiGatewayEvent(req));
  sendLambdaResult(res, result);
});

app.listen(PORT, () => {
  console.log(`WarmthDrop API listening on http://localhost:${PORT}`);
  console.log(`  Mode:     ${isLocalAws ? `LocalStack (${getAwsEndpointUrl()})` : 'Live AWS'}`);
  console.log(`  Region:   ${getAwsRegion()}`);
  console.log(`  Bucket:   ${getPhotosBucketName()}`);
  console.log(`  Table:    ${getItemsTableName()}`);
});
