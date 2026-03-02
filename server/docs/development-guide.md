## Nyaya-Sahayak Backend Development Guide

This guide explains how to work on the Nyaya-Sahayak backend locally: project structure, conventions, and common workflows.

---

## 1. Project Structure

At a high level:

```text
nyaya-sahayak-backend/
├── packages/
│   ├── infrastructure/      # AWS CDK stacks
│   ├── lambda-functions/    # All Lambda handlers (business logic)
│   ├── shared/              # Shared types and utilities
│   └── tests/               # Property-based and integration tests
├── src/                     # Optional local Express wrapper / tooling
├── docs/                    # API and developer documentation
├── docker-compose.yml       # LocalStack + OpenSearch test environment
├── jest.config.js           # Unit/property test config
├── jest.integration.config.js
├── tsconfig.json
└── package.json             # Monorepo root (workspaces)
```

Key packages:

- `packages/shared`: TypeScript interfaces and utility functions (`validation`, `chunking`, `error-handler`, `logger`, `response-formatter`).
- `packages/lambda-functions`: Domain‑specific Lambda packages:
  - `document-processor`
  - `contradiction-analyzer`
  - `legal-research`
  - `draft-generator`
  - `translation`
- `packages/infrastructure`: CDK stacks:
  - `StorageStack`
  - `ComputeStack`
  - `APIStack`
  - `AIStack`
  - `SecurityStack`
- `packages/tests`: Fast‑Check property tests, integration tests, and AWS service mocks.

---

## 2. Getting Started

From the backend root (`server`):

```bash
npm install
```

This installs all workspace dependencies (shared, lambdas, infrastructure, tests).

Optional: run the local Express app (if used as a façade over Lambdas):

```bash
npm run dev
```

This uses `ts-node-dev` to watch and restart on changes.

---

## 3. Running Tests

### 3.1 Unit / Property Tests

```bash
npm run test:unit
```

This executes Jest with:

- Fast‑Check property tests for:
  - Chunking (`chunking.test.ts`)
  - Validation (`validation.test.ts`)
  - Error handling (`error-handling.test.ts`)

### 3.2 Integration Tests (LocalStack + OpenSearch)

1. Ensure Docker Desktop is running.
2. Start services:

```bash
npm run docker:up
```

3. Run integration tests:

```bash
npm run test:integration
```

4. Tear down services when done:

```bash
npm run docker:down
```

Integration suites cover:

- Document upload and metadata persistence
- Contradiction analysis end‑to‑end flow
- Legal research search + citation verification
- Draft generation and storage
- Translation and history tracking

Logs for LocalStack/OpenSearch can be tailed via:

```bash
npm run docker:logs
```

---

## 4. Coding Standards

- **Language**: TypeScript with `strict` mode enabled.
- **Linting**: ESLint (`npm run lint`).
- **Formatting**: Prettier (`npm run format`).
- **Error handling**:
  - Use `NyayaError` for domain errors.
  - Map errors with `handleError` and return via `createErrorResponse` or `formatErrorResponse`.
- **Responses**:
  - Use `formatSuccessResponse` and `formatPaginatedResponse` from shared utilities.
- **Validation**:
  - Centralize checks in `validation.ts` (file type/size, metadata, emails, sanitization).

Before committing:

```bash
npm run lint
npm run test:unit
```

---

## 5. Working on Lambda Handlers

Each Lambda package under `packages/lambda-functions` follows a similar layout:

```text
packages/lambda-functions/<service>/
├── src/
│   ├── handlers/           # `index.ts` for each Lambda
│   └── lib/                # Service-specific business logic
├── package.json
└── tsconfig.json
```

General pattern inside a handler:

1. Parse and validate input (use `validation` utilities).
2. Execute business logic (chunking, contradiction detection, research, etc.).
3. Interact with mocks or real AWS SDK clients depending on environment.
4. Format and return the response using shared utilities.

Keep AWS‑specific wiring thin; move core business rules to `lib/` so they are easy to test.

---

## 6. Local vs AWS Execution

- **Local (Docker/LocalStack)**:
  - Use mocks and LocalStack endpoints for S3, DynamoDB, Lambda, API Gateway, and OpenSearch.
  - Configure using `.env.test` and helper utilities in `packages/tests/src/helpers/local-env.ts`.
- **AWS**:
  - SDK clients point to real AWS endpoints and use IAM roles from CDK.
  - Same business logic modules are used in both environments.

When adding new services or handlers, update:

- CDK stacks (compute/API) to wire new Lambdas and routes.
- Tests (property + integration) to maintain coverage.

---

## 7. Frontend Integration Notes

Once the API stack is deployed, the frontend needs:

- `REACT_APP_API_URL`
- `REACT_APP_COGNITO_USER_POOL_ID`
- `REACT_APP_COGNITO_CLIENT_ID`
- `REACT_APP_REGION`

Set these in the frontend `.env` and verify:

1. Login via Cognito.
2. Upload a document.
3. Run contradiction analysis.
4. Perform legal research.
5. Generate a draft.
6. Translate a document.

Any issues found during these flows should be logged as backend bugs and accompanied by test cases where possible.

