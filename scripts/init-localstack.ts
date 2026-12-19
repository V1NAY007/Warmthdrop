import {
  CreateTableCommand,
  DescribeTableCommand,
  DynamoDBClient,
  ResourceInUseException,
  waitUntilTableExists,
} from '@aws-sdk/client-dynamodb';
import {
  BucketAlreadyExists,
  BucketAlreadyOwnedByYou,
  CreateBucketCommand,
  HeadBucketCommand,
  PutBucketCorsCommand,
  PutPublicAccessBlockCommand,
  S3Client,
} from '@aws-sdk/client-s3';

const region = process.env.AWS_REGION || process.env.AWS_DEFAULT_REGION || 'us-east-1';
const endpoint = process.env.AWS_ENDPOINT_URL?.trim() || 'http://localhost:4566';
const bucketName = process.env.PHOTOS_BUCKET || 'warmthdrop-photos-local';
const tableName = process.env.ITEMS_TABLE || 'WarmthDropItems';
const allowedOrigin = process.env.ALLOWED_ORIGIN || '*';

const clientConfig = {
  region,
  endpoint,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || 'test',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || 'test',
  },
};

const s3 = new S3Client({ ...clientConfig, forcePathStyle: true });
const dynamodb = new DynamoDBClient(clientConfig);

async function waitForLocalStack(maxAttempts = 20, delayMs = 1500): Promise<void> {
  const healthUrl = `${endpoint.replace(/\/$/, '')}/_localstack/health`;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const res = await fetch(healthUrl);
      if (res.ok) {
        const data = (await res.json()) as { services?: Record<string, string> };
        const s3Ready = data.services?.s3 === 'available' || data.services?.s3 === 'running';
        const ddbReady =
          data.services?.dynamodb === 'available' || data.services?.dynamodb === 'running';
        if (s3Ready && ddbReady) {
          return;
        }
      }
    } catch {
      // Retry until LocalStack responds.
    }
    if (attempt < maxAttempts) {
      console.log(`Waiting for LocalStack at ${endpoint} (${attempt}/${maxAttempts})...`);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw new Error(`LocalStack was not ready at ${endpoint} after ${maxAttempts} attempts`);
}

async function ensureBucket(): Promise<void> {
  let exists = false;
  try {
    await s3.send(new HeadBucketCommand({ Bucket: bucketName }));
    exists = true;
    console.log(`S3 bucket already exists: ${bucketName}`);
  } catch {
    // Attempt creation below.
  }

  if (!exists) {
    try {
      await s3.send(new CreateBucketCommand({ Bucket: bucketName }));
      console.log(`Created S3 bucket: ${bucketName}`);
    } catch (err) {
      if (err instanceof BucketAlreadyOwnedByYou || err instanceof BucketAlreadyExists) {
        console.log(`S3 bucket already exists: ${bucketName}`);
      } else {
        throw err;
      }
    }
  }

  await s3.send(
    new PutPublicAccessBlockCommand({
      Bucket: bucketName,
      PublicAccessBlockConfiguration: {
        BlockPublicAcls: true,
        BlockPublicPolicy: true,
        IgnorePublicAcls: true,
        RestrictPublicBuckets: true,
      },
    }),
  );

  await s3.send(
    new PutBucketCorsCommand({
      Bucket: bucketName,
      CORSConfiguration: {
        CORSRules: [
          {
            AllowedOrigins: [allowedOrigin],
            AllowedMethods: ['GET', 'PUT', 'HEAD'],
            AllowedHeaders: ['*'],
            ExposeHeaders: ['ETag'],
            MaxAgeSeconds: 3000,
          },
        ],
      },
    }),
  );
  console.log(`Applied private access block and CORS policy on ${bucketName}`);
}

async function ensureTable(): Promise<void> {
  try {
    await dynamodb.send(new DescribeTableCommand({ TableName: tableName }));
    console.log(`DynamoDB table already exists: ${tableName}`);
    return;
  } catch (err) {
    const name = typeof err === 'object' && err !== null && 'name' in err ? String(err.name) : '';
    if (name !== 'ResourceNotFoundException') {
      throw err;
    }
  }

  try {
    await dynamodb.send(
      new CreateTableCommand({
        TableName: tableName,
        BillingMode: 'PAY_PER_REQUEST',
        AttributeDefinitions: [
          { AttributeName: 'itemId', AttributeType: 'S' },
          { AttributeName: 'status', AttributeType: 'S' },
          { AttributeName: 'createdAt', AttributeType: 'S' },
        ],
        KeySchema: [{ AttributeName: 'itemId', KeyType: 'HASH' }],
        GlobalSecondaryIndexes: [
          {
            IndexName: 'StatusCreatedAtIndex',
            KeySchema: [
              { AttributeName: 'status', KeyType: 'HASH' },
              { AttributeName: 'createdAt', KeyType: 'RANGE' },
            ],
            Projection: { ProjectionType: 'ALL' },
          },
        ],
      }),
    );
    console.log(`Created DynamoDB table: ${tableName}`);
  } catch (err) {
    if (err instanceof ResourceInUseException) {
      console.log(`DynamoDB table already exists: ${tableName}`);
      return;
    }
    throw err;
  }

  await waitUntilTableExists({ client: dynamodb, maxWaitTime: 60 }, { TableName: tableName });
  console.log(`DynamoDB table is ACTIVE: ${tableName}`);
}

async function main(): Promise<void> {
  console.log(`Bootstrapping LocalStack resources at ${endpoint} (${region})`);
  await waitForLocalStack();
  await ensureBucket();
  await ensureTable();
  console.log('LocalStack initialization complete.');
}

main().catch((err) => {
  console.error('LocalStack initialization failed:', err);
  process.exit(1);
});
