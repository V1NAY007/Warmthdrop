# WarmthDrop

Serverless winter clothing and blanket donation matching platform built on AWS (API Gateway HTTP API, Lambda, S3, DynamoDB, Cognito, and Amplify). Donors upload photos directly to a private S3 bucket via pre-signed URLs; shelters browse filtered listings and claim items atomically using DynamoDB conditional updates.

## Architecture

```text
+-----------------------------------------------------------------------+
|                         React + Vite Frontend                         |
|                    (Local dev or AWS Amplify Hosting)                 |
|  - Donor View (direct S3 PUT + progress bar)                          |
|  - Shelter View (filters, atomic Claim, Picked Up / Release)          |
|  - AWS Inspector Drawer (bucket, imageKey, s3Verified, transitions)   |
+-------------------+-------------------------------+-------------------+
                    |                               |
          1. REST / JSON                 2. Direct PUT (pre-signed URL)
                    |                    4. Signed GET (1h TTL)
                    v                               v
+-----------------------------------+   +-------------------------------+
|    API Gateway HTTP API (prod)    |   |   Private S3 Bucket           |
|  - POST   /upload-url             |   |   warmthdrop-photos-...       |
|  - POST   /items                  |   |   prefix: uploads/<itemId>.*  |
|  - GET    /items                  |   +---------------+---------------+
|  - PATCH  /items/{itemId}/claim   |                   |
|  - PATCH  /items/{itemId}/status  |          s3:ObjectCreated:*
+-------------------+---------------+                   |
                    |                                   v
                    v                   +-------------------------------+
+-----------------------------------+   |   ProcessUploadFunction       |
|       Lambda Functions (TS)       |   |   (HeadObject -> UpdateItem)  |
|  GetUploadUrl / CreateItem /      |   +---------------+---------------+
|  ListItems / ClaimItem /          |                   |
|  UpdateStatus                     |                   |
+-------------------+---------------+                   |
                    |                                   |
                    +-----------------+-----------------+
                                      |
                                      v
                    +-----------------------------------+
                    |  DynamoDB: WarmthDropItems        |
                    |  PK: itemId (S)                   |
                    |  GSI: StatusCreatedAtIndex        |
                    |       (status HASH, createdAt SK) |
                    +-----------------------------------+

Optional Auth: Amazon Cognito User Pool (warmthdrop-users) + Web Client
```

In local development, `backend/src/localServer.ts` wraps the exact same Lambda handlers in Express and runs the `processUpload` `HeadObject` verification step right after `POST /items` when `AWS_ENDPOINT_URL` is set, so `s3Verified`, `imageSizeBytes`, and `contentType` match live AWS behavior.

## Repository Layout

- `infra/template.yaml` — AWS SAM template defining HTTP API, private S3 bucket, DynamoDB table + GSI, Cognito User Pool, and all 6 Lambda functions (`esbuild`).
- `docker-compose.yml` — LocalStack configuration (`s3,dynamodb` on port `4566` with persistence).
- `shared/types.ts` — Shared TypeScript domain models and API contracts.
- `backend/` — AWS SDK v3 client factory, Lambda handlers, and local Express wrapper.
- `scripts/` — Idempotent LocalStack bootstrap (`init-localstack.ts`) and winter gear seed script (`seed.ts`).
- `frontend/` — React + Vite + TypeScript + Tailwind CSS UI configured for AWS Amplify (`amplify.yml`).

## Root npm Scripts

| Script | Description |
| :--- | :--- |
| `npm run local:up` | Start LocalStack via `docker compose up -d` |
| `npm run local:down` | Stop LocalStack via `docker compose down` |
| `npm run local:init` | Create `warmthdrop-photos-local` bucket (private + CORS) and `WarmthDropItems` table + GSI |
| `npm run local:seed` | Generate 8 SVG winter gear photos, upload to S3, and upsert matching DynamoDB items |
| `npm run local:bootstrap` | Run `local:up`, `local:init`, and `local:seed` in sequence |
| `npm run dev:backend` | Run the local Express API wrapper on `http://localhost:4000` |
| `npm run dev:frontend` | Run the Vite dev server on `http://localhost:5173` |
| `npm run dev` | Run backend and frontend dev servers together |
| `npm run typecheck` | Run `tsc --noEmit` in both backend and frontend |
| `npm run build` | Type-check and build both backend handlers and frontend bundle |
| `npm run seed` | Seed target environment using `AWS_ENDPOINT_URL`, `PHOTOS_BUCKET`, and `ITEMS_TABLE` |

## Local Development with LocalStack

### 1. Install dependencies

```bash
npm install
```

### 2. Start LocalStack, create resources, and seed sample listings

```bash
npm run local:bootstrap
```

> **Note:** `localstack/localstack:latest` (2026.12+) exits with code `55` unless `LOCALSTACK_AUTH_TOKEN` is exported in your environment. Provide your token (or run against an unauthenticated `localstack/localstack:4.0` container for local testing) while keeping `docker-compose.yml` matched to `SPECS.md`.

### 3. Configure frontend env (optional)

Defaults point to `http://localhost:4000`. To customize:

```bash
cp frontend/.env.example frontend/.env
```

### 4. Start backend and frontend

```bash
AWS_ENDPOINT_URL=http://localhost:4566 \
AWS_REGION=us-east-1 \
PHOTOS_BUCKET=warmthdrop-photos-local \
ITEMS_TABLE=WarmthDropItems \
npm run dev:backend
```

In a second terminal:

```bash
npm run dev:frontend
```

Open `http://localhost:5173`. Use **Demo as Donor** to upload a photo directly to LocalStack S3, switch to **Demo as Shelter** to filter and claim items, and open **AWS Inspector** in the header to verify live S3 object keys, byte sizes, and DynamoDB status transitions.

## Deploying to AWS

### 1. Deploy backend infrastructure with AWS SAM

Prerequisites: AWS CLI configured with credentials and AWS SAM CLI installed.

```bash
cd infra
sam build
sam deploy --guided
```

During `--guided`, keep or supply `AllowedOrigin` (use your Amplify domain after first frontend deploy, or `*` for initial testing). Save the stack outputs:

- `ApiUrl`
- `PhotosBucketName`
- `ItemsTableName`
- `CognitoUserPoolId`
- `CognitoClientId`

### 2. Seed live AWS environment (optional)

```bash
AWS_REGION=us-east-1 \
PHOTOS_BUCKET=<PhotosBucketName> \
ITEMS_TABLE=<ItemsTableName> \
npm run seed
```

### 3. Deploy frontend with AWS Amplify

1. Push the repository to GitHub/GitLab/CodeCommit.
2. In AWS Amplify Console, connect the repository; Amplify detects `amplify.yml` (`appRoot: frontend`, artifact dir `dist`).
3. Configure environment variables in Amplify:
   - `VITE_API_BASE_URL=<ApiUrl>`
   - `VITE_COGNITO_REGION=<your-region>`
   - `VITE_COGNITO_USER_POOL_ID=<CognitoUserPoolId>`
   - `VITE_COGNITO_CLIENT_ID=<CognitoClientId>`
4. Trigger a build and deploy, then update `AllowedOrigin` in SAM (`sam deploy --parameter-overrides AllowedOrigin=https://<your-amplify-domain>`) to lock down API Gateway and S3 CORS.

## Key Safety Guarantees

- **DynamoDB reserved words**: `status`, `size`, and `condition` are always aliased via `ExpressionAttributeNames` (`#status`, `#size`, `#condition`).
- **Race-free S3 verification**: Both `POST /items` and `ProcessUploadFunction` use `UpdateItem`. `POST /items` uses `if_not_exists(s3Verified, :false)` so metadata writes never clobber an earlier S3 trigger result.
- **Atomic claiming**: `PATCH /items/{itemId}/claim` enforces `ConditionExpression: "#status = :available"` and returns HTTP `409 Conflict` when another shelter claimed the item first.
- **Private S3 storage**: Public access is blocked; `GET /items` returns 1-hour pre-signed `GetObject` URLs, and `POST /upload-url` validates allowed MIME types (`image/jpeg`, `image/png`, `image/webp`) and binds `ContentType` to the signed `PutObjectCommand`.
