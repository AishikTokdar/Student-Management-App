# Student Management Web App

## Overview
A simple web application demonstrating CRUD (Create, Read, Update, Delete) operations for student records using Node.js + Express and AWS DynamoDB. The app is intended as a reference for integrating server-side REST APIs with DynamoDB secured via AWS IAM.

Key goals:
- Demonstrate DynamoDB usage with the AWS SDK for JavaScript (v2).
- Provide a minimal Express API for students.
- Show example IAM permissions and CLI commands for local setup.

## Tech stack
- Frontend: plain HTML/CSS/JavaScript (static assets served by Express)
- Backend: Node.js, Express
- Database: AWS DynamoDB
- AWS SDK: `aws-sdk`
- Deployment target: any environment with AWS credentials configured (local development, EC2, Lambda, ECS, etc.)

## Prerequisites
- Node.js (>= 12)
- npm
- AWS account
- AWS CLI configured locally (aws configure) or environment variables set:
  - AWS_ACCESS_KEY_ID
  - AWS_SECRET_ACCESS_KEY
  - AWS_REGION

Install backend dependencies:
```bash
npm install express aws-sdk body-parser
```

## Quick start (local)
1. Clone repository:
```bash
git clone <repository_url>
cd Student-Management-App
```
2. Configure AWS CLI (if not already):
```bash
aws configure
```
3. Create the DynamoDB table (see below for schema). Example CLI command:
```bash
aws dynamodb create-table \
  --table-name students \
  --attribute-definitions AttributeName=studentId,AttributeType=S \
  --key-schema AttributeName=studentId,KeyType=HASH \
  --provisioned-throughput ReadCapacityUnits=5,WriteCapacityUnits=5
```
4. Start the server:
```bash
node app.js
```
5. Open browser at: http://localhost:3000

## DynamoDB table schema
- Table name: students
- Partition key: studentId (String)
- Recommended attributes per item:
  - studentId: string (UUID or generated ID)
  - name: string
  - age: number
  - grade: string
  - createdAt: ISO timestamp
  - updatedAt: ISO timestamp

Example item:
```json
{
  "studentId": "a1b2c3",
  "name": "Jane Doe",
  "age": 16,
  "grade": "10",
  "createdAt": "2025-01-01T12:00:00Z",
  "updatedAt": "2025-01-02T09:00:00Z"
}
```

## Minimal IAM policy (example)
Grant your application permission to perform CRUD on the `students` table. Attach to the IAM role or user used by the app.
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "dynamodb:GetItem",
        "dynamodb:PutItem",
        "dynamodb:UpdateItem",
        "dynamodb:DeleteItem",
        "dynamodb:Query",
        "dynamodb:Scan"
      ],
      "Resource": "arn:aws:dynamodb:REGION:ACCOUNT_ID:table/students"
    }
  ]
}
```
Replace REGION and ACCOUNT_ID with your values.

## Backend configuration
- The app uses `aws-sdk`'s default credential provider chain:
  1. Environment variables (AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_REGION)
  2. Shared credentials file (~/.aws/credentials)
  3. IAM role (when running on AWS)
- If the code sets an explicit region, ensure it matches your table's region.

## API Endpoints (examples)
Base URL: http://localhost:3000/api/students

- Create student (POST)
  Request:
  ```bash
  curl -X POST http://localhost:3000/api/students \
    -H "Content-Type: application/json" \
    -d '{"name":"John Doe","age":17,"grade":"11"}'
  ```
  Response (201 Created):
  ```json
  {
    "studentId": "generated-id",
    "name": "John Doe",
    "age": 17,
    "grade": "11",
    "createdAt": "...",
    "updatedAt": "..."
  }
  ```

- Get student by ID (GET)
  ```bash
  curl http://localhost:3000/api/students/{studentId}
  ```

- Update student (PUT)
  ```bash
  curl -X PUT http://localhost:3000/api/students/{studentId} \
    -H "Content-Type: application/json" \
    -d '{"name":"John D.","age":18}'
  ```

- Delete student (DELETE)
  ```bash
  curl -X DELETE http://localhost:3000/api/students/{studentId}
  ```

Adjust {studentId} with the actual ID.

## Frontend
- The frontend is a minimal UI that sends requests to the Express API. By default the app serves static files (if included) from a public directory. Open the root URL to interact with forms and buttons that call the API.

## Error handling & troubleshooting
- Common AWS SDK errors:
  - Credentials error: "Missing credentials in config" — ensure AWS credentials are configured or environment variables are set.
  - Resource not found: check the table name and region match.
- DynamoDB throughput exceptions: Monitor table provisioned capacity or enable on-demand mode.
- CORS issues (if serving frontend from a different origin): enable CORS headers in Express.

## Development tips
- Use AWS DynamoDB Local for offline development:
  - Download DynamoDB Local and run it, then configure AWS SDK to point to http://localhost:8000.
- Use UUIDs for studentId (e.g., npm package `uuid`) to avoid collisions.
- Validate payloads on the server side before writing to DynamoDB.

## Testing
- Manual testing via curl or via the provided frontend.
- Optional: Add unit/integration tests using Jest and mock AWS SDK calls with `aws-sdk-mock` or by using DynamoDB Local.

## Deployment (detailed)

This section provides practical deployment options and examples. Before deploying, ensure the app is configured with the correct environment variables and that the DynamoDB table exists (see "DynamoDB table schema" above). The backend's default table name is StudentRecords; you can override it with the STUDENTS_TABLE_NAME environment variable.

Common environment variables
- AWS_REGION (or AWS_DEFAULT_REGION)
- AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY (or use an IAM role)
- STUDENTS_TABLE_NAME (default: StudentRecords)
- PORT (default: 3000)
- NODE_ENV (development|production)

Create a .env file for local testing (do not commit credentials):
```
AWS_REGION=ap-south-1
STUDENTS_TABLE_NAME=StudentRecords
PORT=3000
```

Create the DynamoDB table (example CLI):
```bash
aws dynamodb create-table \
  --table-name StudentRecords \
  --attribute-definitions AttributeName=StudentID,AttributeType=S \
  --key-schema AttributeName=StudentID,KeyType=HASH \
  --billing-mode PAY_PER_REQUEST
```

1) Run locally (development)
```bash
git clone <repo>
cd Student-Management-App
npm install
# set environment variables or create .env
node server.js
# open http://localhost:3000
```
Use PM2 for production process management:
```bash
npm install -g pm2
pm2 start server.js --name student-app --env production
pm2 startup
pm2 save
```

2) Docker (recommended for portability)
- Add a Dockerfile (example):
  - FROM node:18-alpine
  - WORKDIR /app
  - COPY package*.json ./
  - RUN npm ci --only=production
  - COPY . .
  - ENV PORT=3000
  - EXPOSE 3000
  - CMD ["node","server.js"]
- Build and run:
```bash
docker build -t student-app .
docker run -e AWS_REGION=ap-south-1 -e STUDENTS_TABLE_NAME=StudentRecords -p 3000:3000 student-app
```
For multi-container or local infra, use docker-compose to define services and secrets.

3) AWS Elastic Beanstalk (quick deploy for Node.js)
```bash
eb init -p node.js student-app --region <REGION>
eb create student-app-env
# set environment variables (AWS credentials are handled by role if using EB instance profile)
eb setenv AWS_REGION=ap-south-1 STUDENTS_TABLE_NAME=StudentRecords PORT=3000
eb deploy
```
Use Beanstalk logs & health checks for diagnosis. Configure EB security groups to restrict inbound traffic.

4) AWS ECS / Fargate (containerized production)
- Build and push image to ECR, then create a Task Definition with container port 3000.
- Set container environment variables via Task Definition or Secrets Manager.
- Use an Application Load Balancer + target group with health check path /health.
- Prefer IAM task role for DynamoDB access.

5) AWS Lambda + API Gateway (serverless)
- This app is an Express server — to run in Lambda use a wrapper (e.g., aws-serverless-express or @vendia/serverless-express) and package accordingly.
- Alternatively refactor handlers into smaller functions and deploy with SAM/Serverless Framework.
- Use IAM role with least privilege for DynamoDB access.

6) EC2 manual deploy
- Provision EC2 instance, install Node.js, clone repo, npm install.
- Use systemd or PM2 to keep the service running and configure nginx as a reverse proxy with TLS.
- Store AWS credentials using instance profile (preferred) or environment variables.

Security & IAM
- Grant the application least-privilege access to DynamoDB. Example policy (replace region/account/table):
```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Action": [
      "dynamodb:GetItem",
      "dynamodb:PutItem",
      "dynamodb:UpdateItem",
      "dynamodb:DeleteItem",
      "dynamodb:Scan",
      "dynamodb:Query"
    ],
    "Resource": "arn:aws:dynamodb:<REGION>:<ACCOUNT_ID>:table/StudentRecords"
  }]
}
```
- Prefer IAM roles (EC2, ECS task role, or Lambda execution role) to embedding credentials.
- Use AWS Secrets Manager or Parameter Store for sensitive config when possible.

CI / CD suggestions
- Build Docker image and push to registry (ECR, Docker Hub) in CI.
- Run integration tests (or use DynamoDB Local) in CI before promotion.
- Use GitHub Actions, GitLab CI or other runners to automate build → test → deploy to staging and production.

Monitoring & health checks
- Use the /health endpoint for load balancer health checks.
- Centralize logs (CloudWatch, ELK, or a logging service). On EC2/ECS, forward Node stdout/stderr to your log system.
- Enable alarms for high error rates or throttling.

Troubleshooting
- "Missing credentials in config": verify credentials/environment or use IAM role on AWS.
- "ResourceNotFoundException": ensure table name and region match.
- Throughput / throttling: consider on-demand billing or increase provisioned capacity.

Tips
- Keep STUDENTS_TABLE_NAME and AWS_REGION in environment variables to avoid code changes across environments.
- Use infrastructure-as-code (CloudFormation, Terraform) to manage table, roles, and networking in repeatable way.

## Contributing
- Fork, create a feature branch, and open a pull request.
- Document breaking changes and update README accordingly.

## License & Contact
- Add your preferred license file (e.g., MIT).
- For questions, open an issue in the repository.

<!-- End of README -->
