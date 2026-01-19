# Express + AWS Lambda - Complete Development Guide

A comprehensive guide for running Express.js applications in AWS Lambda locally, with examples for MongoDB, Docker, and various configurations.

---

## Table of Contents

1. [Requirements](#requirements)
2. [Initial Setup](#initial-setup)
3. [Basic Express + Lambda Setup](#basic-express--lambda-setup)
4. [MongoDB Integration](#mongodb-integration)
5. [Docker Setup](#docker-setup)
6. [Production Deployment](#production-deployment)
7. [Troubleshooting](#troubleshooting)

---

## Requirements

### macOS Apple Silicon / M4

- **Node.js**: 16 or later (LTS recommended)
- **npm**: Comes with Node.js
- **Docker Desktop** (optional, for Docker scenarios)
- **MongoDB** (optional, for database scenarios)
- Internet connection for package installation

---

## Initial Setup

### 1. Install Node.js

Download from: [https://nodejs.org](https://nodejs.org)

**Verify installation:**
```bash
node -v
npm -v
```

### 2. Install Serverless Framework v3

**Remove existing version (if any):**
```bash
npm uninstall -g serverless
```

**Install v3:**
```bash
npm install -g serverless@3
```

**Verify:**
```bash
serverless --version
```

**Expected output:**
```
Framework Core: 3.x.x
```

---

## Basic Express + Lambda Setup

### Project Structure
```
lambda-app/
├── app.js
├── handlers/
│   └── handler.js
├── serverless.yml
├── package.json
├── .env
└── README.md
```

### Step 1: Initialize Project
```bash
mkdir lambda-app
cd lambda-app
npm init -y
```

### Step 2: Install Dependencies
```bash
npm install express serverless-http serverless-offline dotenv --save
```

### Step 3: Create Files

**`app.js`** - Main Express Application
```javascript
const express = require("express");
const app = express();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.get("/", (req, res) => {
  res.json({ 
    message: "Express + Lambda API",
    timestamp: new Date().toISOString()
  });
});

app.get("/users", (req, res) => {
  res.json({ 
    users: ["Nayi", "Ammu"],
    count: 2
  });
});

app.post("/users", (req, res) => {
  const { name } = req.body;
  res.status(201).json({ 
    message: "User created",
    user: { name, id: Date.now() }
  });
});

// Error handling
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: "Something went wrong!" });
});

module.exports = app;
```

**`handlers/handler.js`** - Lambda Handler
```javascript
const serverless = require("serverless-http");
const app = require("../app");

module.exports.handler = serverless(app);
```

**`serverless.yml`** - Serverless Configuration
```yaml
service: express-lambda-app

provider:
  name: aws
  runtime: nodejs18.x
  region: us-east-1
  stage: ${opt:stage, 'dev'}

functions:
  api:
    handler: handlers/handler.handler
    events:
      - http:
          path: /{proxy+}
          method: any
          cors: true

plugins:
  - serverless-offline

custom:
  serverless-offline:
    httpPort: 3000
    noPrependStageInUrl: true
```

**`package.json`** - Add Scripts
```json
{
  "name": "lambda-app",
  "version": "1.0.0",
  "scripts": {
    "start": "serverless offline",
    "dev": "serverless offline --stage dev",
    "deploy": "serverless deploy --stage prod"
  },
  "dependencies": {
    "express": "^4.18.2",
    "serverless-http": "^3.2.0",
    "dotenv": "^16.3.1"
  },
  "devDependencies": {
    "serverless-offline": "^13.3.0"
  }
}
```

### Step 4: Run Locally
```bash
npm start
```

**Expected output:**
```
Server ready: http://localhost:3000
```

### Step 5: Test Endpoints

**Browser or cURL:**
```bash
# GET request
curl http://localhost:3000/users

# POST request
curl -X POST http://localhost:3000/users \
  -H "Content-Type: application/json" \
  -d '{"name":"John"}'
```

---

## MongoDB Integration

### Scenario 1: Local MongoDB

#### Install MongoDB

**macOS (using Homebrew):**
```bash
brew tap mongodb/brew
brew install mongodb-community@7.0
brew services start mongodb-community@7.0
```

**Verify:**
```bash
mongosh
```

#### Project Structure
```
lambda-app/
├── app.js
├── handlers/
│   └── handler.js
├── models/
│   └── User.js
├── config/
│   └── database.js
├── routes/
│   └── users.js
├── serverless.yml
├── package.json
└── .env
```

#### Install Dependencies
```bash
npm install mongoose --save
```

#### Configuration Files

**`.env`**
```env
MONGODB_URI=mongodb://localhost:27017/lambda-dev
NODE_ENV=development
```

**`config/database.js`**
```javascript
const mongoose = require("mongoose");
require("dotenv").config();

let cachedConnection = null;

const connectDB = async () => {
  if (cachedConnection) {
    console.log("Using cached database connection");
    return cachedConnection;
  }

  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });

    cachedConnection = conn;
    console.log(`MongoDB Connected: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
```

**`models/User.js`**
```javascript
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: 2,
      maxlength: 50
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, "Please provide a valid email"]
    },
    age: {
      type: Number,
      min: 0,
      max: 120
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("User", userSchema);
```

**`routes/users.js`**
```javascript
const express = require("express");
const router = express.Router();
const User = require("../models/User");

// Get all users
router.get("/", async (req, res) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    res.json({ success: true, count: users.length, data: users });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get single user
router.get("/:id", async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, error: "User not found" });
    }
    res.json({ success: true, data: user });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Create user
router.post("/", async (req, res) => {
  try {
    const user = await User.create(req.body);
    res.status(201).json({ success: true, data: user });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// Update user
router.put("/:id", async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!user) {
      return res.status(404).json({ success: false, error: "User not found" });
    }
    res.json({ success: true, data: user });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// Delete user
router.delete("/:id", async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, error: "User not found" });
    }
    res.json({ success: true, data: {} });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
```

**`app.js`** (Updated with MongoDB)
```javascript
const express = require("express");
const connectDB = require("./config/database");
const userRoutes = require("./routes/users");
require("dotenv").config();

const app = express();

// Connect to database
connectDB();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.get("/", (req, res) => {
  res.json({ 
    message: "Express + Lambda + MongoDB API",
    timestamp: new Date().toISOString()
  });
});

app.use("/api/users", userRoutes);

// Error handling
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, error: "Server Error" });
});

module.exports = app;
```

#### Test MongoDB Integration
```bash
npm start
```

**Test CRUD operations:**
```bash
# Create user
curl -X POST http://localhost:3000/api/users \
  -H "Content-Type: application/json" \
  -d '{"name":"Alice","email":"alice@example.com","age":25}'

# Get all users
curl http://localhost:3000/api/users

# Get single user (replace ID)
curl http://localhost:3000/api/users/65a1b2c3d4e5f6g7h8i9j0k1

# Update user
curl -X PUT http://localhost:3000/api/users/65a1b2c3d4e5f6g7h8i9j0k1 \
  -H "Content-Type: application/json" \
  -d '{"age":26}'

# Delete user
curl -X DELETE http://localhost:3000/api/users/65a1b2c3d4e5f6g7h8i9j0k1
```

---

### Scenario 2: MongoDB Atlas (Cloud)

#### Setup MongoDB Atlas

1. Go to [https://www.mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas)
2. Create free account
3. Create cluster
4. Get connection string

#### Update `.env`
```env
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/dbname?retryWrites=true&w=majority
NODE_ENV=production
```

#### Same code works - just change connection string!

---

## Docker Setup

### Scenario: Express + MongoDB in Docker

#### Project Structure
```
lambda-app/
├── app.js
├── handlers/
├── models/
├── routes/
├── config/
├── Dockerfile
├── docker-compose.yml
├── .dockerignore
├── serverless.yml
└── package.json
```

#### Create Docker Files

**`Dockerfile`**
```dockerfile
FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy application files
COPY . .

# Expose port
EXPOSE 3000

# Start application
CMD ["npm", "start"]
```

**`.dockerignore`**
```
node_modules
npm-debug.log
.env
.git
.gitignore
README.md
docker-compose.yml
Dockerfile
```

**`docker-compose.yml`**
```yaml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=development
      - MONGODB_URI=mongodb://mongo:27017/lambda-dev
    depends_on:
      - mongo
    volumes:
      - .:/app
      - /app/node_modules
    command: npm run dev

  mongo:
    image: mongo:7.0
    ports:
      - "27017:27017"
    volumes:
      - mongodb_data:/data/db
    environment:
      - MONGO_INITDB_DATABASE=lambda-dev

volumes:
  mongodb_data:
```

#### Run with Docker
```bash
# Build and start
docker-compose up --build

# Run in background
docker-compose up -d

# View logs
docker-compose logs -f app

# Stop
docker-compose down

# Stop and remove volumes
docker-compose down -v
```

#### Test Dockerized Application
```bash
# Same endpoints work
curl http://localhost:3000/api/users
```

---

## Production Deployment

### Update `serverless.yml` for Production
```yaml
service: express-lambda-app

provider:
  name: aws
  runtime: nodejs18.x
  region: us-east-1
  stage: ${opt:stage, 'dev'}
  environment:
    MONGODB_URI: ${env:MONGODB_URI}
    NODE_ENV: ${env:NODE_ENV}

functions:
  api:
    handler: handlers/handler.handler
    timeout: 30
    memorySize: 512
    events:
      - http:
          path: /{proxy+}
          method: any
          cors:
            origin: '*'
            headers:
              - Content-Type
              - X-Amz-Date
              - Authorization
              - X-Api-Key

plugins:
  - serverless-offline

custom:
  serverless-offline:
    httpPort: 3000
    noPrependStageInUrl: true
```

### Deploy to AWS
```bash
# Set environment variables
export MONGODB_URI="your-mongodb-uri"
export NODE_ENV="production"

# Deploy
serverless deploy --stage prod

# View logs
serverless logs -f api --stage prod

# Remove deployment
serverless remove --stage prod
```

---

## Troubleshooting

### Common Issues

#### 1. Port Already in Use
```bash
# Find process using port 3000
lsof -i :3000

# Kill process
kill -9 <PID>
```

#### 2. MongoDB Connection Failed
```bash
# Check MongoDB is running
brew services list

# Restart MongoDB
brew services restart mongodb-community@7.0

# Test connection
mongosh
```

#### 3. Serverless Offline Not Found
```bash
# Reinstall
npm install serverless-offline --save-dev
```

#### 4. Module Not Found
```bash
# Clear cache and reinstall
rm -rf node_modules package-lock.json
npm install
```

#### 5. Docker Issues
```bash
# Restart Docker Desktop
# Then rebuild

docker-compose down
docker-compose build --no-cache
docker-compose up
```

### Environment-Specific Issues

**macOS Apple Silicon:**

If native modules fail:
```bash
# Use x86 emulation
arch -x86_64 npm install
```

---

## Additional Scenarios

### Scenario: Add Authentication (JWT)
```bash
npm install jsonwebtoken bcryptjs --save
```

**`middleware/auth.js`**
```javascript
const jwt = require("jsonwebtoken");

const auth = async (req, res, next) => {
  try {
    const token = req.header("Authorization")?.replace("Bearer ", "");
    
    if (!token) {
      throw new Error();
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.id;
    next();
  } catch (error) {
    res.status(401).json({ error: "Please authenticate" });
  }
};

module.exports = auth;
```

### Scenario: Add Logging
```bash
npm install winston --save
```

**`config/logger.js`**
```javascript
const winston = require("winston");

const logger = winston.createLogger({
  level: "info",
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ filename: "error.log", level: "error" }),
    new winston.transports.File({ filename: "combined.log" })
  ]
});

if (process.env.NODE_ENV !== "production") {
  logger.add(new winston.transports.Console({
    format: winston.format.simple()
  }));
}

module.exports = logger;
```

---

## Quick Reference

### Essential Commands
```bash
# Start development
npm start

# Deploy to AWS
serverless deploy --stage prod

# View AWS logs
serverless logs -f api --tail

# Run with Docker
docker-compose up

# Run tests (if configured)
npm test
```

### Environment Variables
```env
# .env file
MONGODB_URI=mongodb://localhost:27017/lambda-dev
NODE_ENV=development
JWT_SECRET=your-secret-key
PORT=3000
```

---

## Resources

- [Serverless Framework Docs](https://www.serverless.com/framework/docs)
- [Express.js Guide](https://expressjs.com/en/guide/routing.html)
- [MongoDB Documentation](https://docs.mongodb.com/)
- [AWS Lambda Docs](https://docs.aws.amazon.com/lambda/)

---

**Happy Coding! 🚀**