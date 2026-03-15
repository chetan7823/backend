# MHT-CET Prep App – Backend (B2C v0)

Minimal NestJS + Prisma backend for an MHT-CET preparation app with anonymous auth, question banks, tests, and scored attempts.

## Prerequisites

- **Node.js** ≥ 18
- **PostgreSQL** running on `localhost:5432` (or configure `DATABASE_URL`)

Quick Postgres via Docker (optional):

```bash
docker run -d --name mhtcet-pg -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=mhtcet -p 5432:5432 postgres:16
```

## Setup

```bash
# 1. Install dependencies
npm install

# 2. Copy env and edit as needed
cp .env.example .env

# 3. Run migrations
npx prisma migrate dev --name init_b2c_no_tenants

# 4. Generate Prisma client
npx prisma generate

# 5. Seed the database

npm run seed

# 6. Start the dev server
npm run start:dev
```

The API runs at `http://localhost:3000/api`.

## Example Flow (curl)

### 1. Anonymous Login

```bash
curl -s -X POST http://localhost:3000/api/auth/anonymous \
  -H "Content-Type: application/json" \
  -d '{"deviceId":"dev-1"}' | jq
# → { "user": {...}, "accessToken": "eyJ..." }
```

Save the token:

```bash
TOKEN="<accessToken from above>"
```

### 2. Create a Question Bank

```bash
curl -s -X POST http://localhost:3000/api/question-banks \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Physics Bank 1"}' | jq
```

### 3. Create a Question

```bash
# Get subjectId and topicId
curl -s http://localhost:3000/api/subjects -H "Authorization: Bearer $TOKEN" | jq
curl -s "http://localhost:3000/api/topics?subjectId=<SUBJECT_ID>" -H "Authorization: Bearer $TOKEN" | jq

curl -s -X POST http://localhost:3000/api/questions \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "bankId": "<BANK_ID>",
    "subjectId": "<SUBJECT_ID>",
    "topicId": "<TOPIC_ID>",
    "qType": "MCQ",
    "stem": "What is the SI unit of force?",
    "options": {"A":"Newton","B":"Joule","C":"Watt","D":"Pascal"},
    "correctAnswer": {"option":"A"},
    "difficulty": 2
  }' | jq
```

### 4. Create a Test & Add Question

```bash
curl -s -X POST http://localhost:3000/api/tests \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Physics Mock 1","mode":"MOCK","timeLimitSec":3600}' | jq

curl -s -X POST http://localhost:3000/api/tests/<TEST_ID>/questions \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"questionId":"<QUESTION_ID>","marks":4}' | jq
```

### 5. Start Attempt, Submit & Get Report

```bash
# Start
curl -s -X POST http://localhost:3000/api/tests/<TEST_ID>/attempts/start \
  -H "Authorization: Bearer $TOKEN" | jq

# Submit
curl -s -X POST http://localhost:3000/api/attempts/<ATTEMPT_ID>/submit \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"responses":{"<QUESTION_ID>":{"option":"A"}},"times":{"<QUESTION_ID>":45}}' | jq

# Report
curl -s http://localhost:3000/api/attempts/<ATTEMPT_ID>/report \
  -H "Authorization: Bearer $TOKEN" | jq
```

## Admin Bulk Import (CSV / XLSX)

No authentication required for import endpoints.

### Download CSV templates

```bash
# Subjects/Topics template
curl -O http://localhost:3000/api/admin/import/templates/subjects-topics

# Questions template
curl -O http://localhost:3000/api/admin/import/templates/questions

# Tests template
curl -O http://localhost:3000/api/admin/import/templates/tests

# Test-questions template
curl -O http://localhost:3000/api/admin/import/templates/test-questions

# Question-banks template
curl -O http://localhost:3000/api/admin/import/templates/question-banks
```

### Import Subjects / Topics / Subtopics

```bash
# Dry run (validate only, no writes)
curl -s -F "file=@./subjects-topics.csv" \
  "http://localhost:3000/api/admin/import/subjects-topics?dryRun=true" | jq

# Actual import
curl -s -F "file=@./subjects-topics.csv" \
  "http://localhost:3000/api/admin/import/subjects-topics?dryRun=false" | jq
```

### Import Question Banks

```bash
curl -s -F "file=@./question-banks.csv" \
  "http://localhost:3000/api/admin/import/question-banks" | jq
```

### Import Questions

```bash
# Dry run
curl -s -F "file=@./questions.csv" \
  "http://localhost:3000/api/admin/import/questions?dryRun=true" | jq

# Actual import
curl -s -F "file=@./questions.csv" \
  "http://localhost:3000/api/admin/import/questions" | jq
```

### Import Tests

```bash
curl -s -F "file=@./tests.csv" \
  "http://localhost:3000/api/admin/import/tests" | jq
```

### Import Test-Question Mappings

```bash
curl -s -F "file=@./test-questions.csv" \
  "http://localhost:3000/api/admin/import/test-questions" | jq
```

### Combined: Tests + Mappings in one call

```bash
curl -s \
  -F "tests=@./tests.csv" \
  -F "test_questions=@./test-questions.csv" \
  "http://localhost:3000/api/admin/import/tests-with-mapping?dryRun=false" | jq
```

### XLSX files work too

```bash
curl -s -F "file=@./questions.xlsx" \
  "http://localhost:3000/api/admin/import/questions" | jq
```
