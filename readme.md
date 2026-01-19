# Node.js AWS Lambda Local Setup (Serverless v3)

This project runs AWS Lambda functions locally using **Serverless Framework v3** and **serverless-offline**.

No AWS account or deployment required.

---

## Setup

1. Install Serverless Framework v3:

```bash
npm install -g serverless@3
```

2. Install project dependencies:

```bash
npm install
npm install serverless-offline --save-dev
```

3. Start the local server:

```bash
serverless offline
```

The server will start on `http://localhost:3000`.

---

## Available Endpoints

- **GET** `/dev/users` - Get users
- **GET** `/dev/orders` - Get orders



