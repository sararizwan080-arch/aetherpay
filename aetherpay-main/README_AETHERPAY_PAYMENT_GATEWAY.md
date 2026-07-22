# 🌐 AetherPay Payment Orchestration Platform

> **Enterprise-Grade Payment Orchestration with Integrated AetherPay Gateway**

## 📦 What's Included

This repository contains the complete AetherPay payment orchestration platform with an integrated AetherPay payment gateway. The solution provides merchants with a unified interface to process payments while maintaining complete gateway abstraction.

### Core Components

1. **Marketing Website** (`aetherpay-web/`)
   - Next.js application
   - Marketing content and brand presence
   - Deployed to: `www.aetherpay.com`

2. **Merchant Dashboard** (`payment-orchestrator/frontend/`)
   - Merchant management interface
   - Transaction monitoring
   - Reporting and analytics
   - Deployed to: `app.aetherpay.com`

3. **Backend API** (`payment-orchestrator/backend/`)
   - Node.js/Express API
   - Payment orchestration engine
   - AetherPay gateway integration
   - Deployed to: `api.aetherpay.com`

4. **Database** (`packages/database/`)
   - PostgreSQL schema
   - Prisma ORM
   - Multi-tenant support

---

## 🚀 Quick Start

### Prerequisites
- Node.js v18+
- PostgreSQL 14+
- Redis (for caching and rate limiting)

### 1. Setup Backend
```bash
cd payment-orchestrator/backend
npm install
cp .env.example .env

# Configure your environment
# Add AETHERPAY_PUBLIC_KEY and AETHERPAY_PRIVATE_KEY

npm run dev
```

Backend runs at: `http://localhost:8888`

### 2. Setup Frontend
```bash
cd payment-orchestrator/frontend
npm install
npm run dev
```

Frontend runs at: `http://localhost:3000`

### 3. Setup Marketing Site
```bash
cd aetherpay-web
npm install
npm run dev
```

Marketing site runs at: `http://localhost:3001`

---

## 🔑 Payment Gateway Integration

### AetherPay Payment Gateway

The platform integrates with AetherPay payment gateway for processing payments.

**Gateway Features:**
- ✅ Multiple payment methods support
- ✅ 3D Secure authentication
- ✅ Fraud detection
- ✅ Webhook notifications
- ✅ Real-time reporting

**Gateway Endpoints:**
- **API**: `https://gateway.aetherpay.co`
- **Webhooks**: `https://api.aetherpay.com/api/aetherpay/webhook`
- **Returns**: `https://api.aetherpay.com/api/aetherpay/return/{orderId}`

### Integration Files

- **Adapter**: `payment-orchestrator/backend/src/adapters/AetherPayAdapter.ts`
- **Service**: `payment-orchestrator/backend/src/services/aetherPayService.ts`
- **Routes**: `payment-orchestrator/backend/src/routes/aetherpay.routes.ts`

### API Documentation

See [AETHERPAY_INTEGRATION_GUIDE.md](./AETHERPAY_INTEGRATION_GUIDE.md) for complete API reference.

---

## 📋 API Endpoints

### Payment Operations

```http
# Create Payment Session
POST /api/aetherpay/payment
Content-Type: application/json

# Get Payment Status
GET /api/aetherpay/status/:orderId

# Webhook Receiver
POST /api/aetherpay/webhook
```

### Merchant Management

```http
# Authentication
POST /api/auth/signup
POST /api/auth/login
POST /api/auth/refresh

# Dashboard Data
GET /api/dashboard/summary
GET /api/dashboard/transactions

# Payment Links
POST /api/payment-links
GET /api/payment-links/:id

# Webhooks
POST /api/webhooks
GET /api/webhooks/:id
```

---

## 🔐 Security Features

- **PCI Compliance**: No raw card data stored
- **Encryption**: AES-256 encryption for sensitive data
- **Rate Limiting**: Protected against DDoS attacks
- **CORS**: Configured for safe cross-origin requests
- **JWT Authentication**: Secure token-based auth
- **Webhook Verification**: HMAC-SHA256 signature verification
- **Idempotency**: Prevents duplicate charges

---

## 📊 Production Deployment

### Prerequisites
- GitHub account with repository set up
- Railway.app account (backend hosting)
- Vercel account (frontend hosting)
- Neon.tech account (database)

### Deployment Steps

1. **Database**: Deploy to Neon (PostgreSQL)
   ```bash
   DATABASE_URL="postgresql://user:pass@host/db"
   npx prisma migrate deploy
   ```

2. **Backend**: Deploy to Railway
   ```
   Root Directory: payment-orchestrator/backend
   Environment Variables: See DEPLOYMENT.md
   ```

3. **Frontend**: Deploy to Vercel
   ```
   Root Directory: payment-orchestrator/frontend
   ```

4. **Marketing Site**: Deploy to Vercel
   ```
   Root Directory: aetherpay-web
   ```

**Detailed Guide**: See [DEPLOYMENT.md](./DEPLOYMENT.md)

---

## 🧪 Testing

### Run Test Suite
```bash
cd payment-orchestrator/backend
node scratch/test-aetherpay-integration.mjs
```

### Test with Sample Card
```bash
curl -X POST http://localhost:8888/api/aetherpay/payment \
  -H "Content-Type: application/json" \
  -d '{
    "order_id": "TEST_123",
    "amount": "99.99",
    "currency": "USD",
    "customer": {
      "first_name": "Test",
      "email": "test@aetherpay.com",
      "country": "US"
    },
    "success_url": "https://example.com/success",
    "public_key": "d6mPeXUDSvLz9Wlvi1",
    "private_key": "Mbofzuuaravpi149K1hqNhlvS5QeDhDR4uMdDBO25acw7D4p2Vonap2Ini"
  }'
```

**Test Cards:**
- Approved: `4242424242424242`
- Declined: `4242424242424343`
- Failed: `9999999999999999`

---

## 📁 Project Structure

```
aetherpay/
├── AETHERPAY_INTEGRATION_GUIDE.md    # Payment gateway API reference
├── DEPLOYMENT.md                      # Production deployment guide
├── SETUP_WHITELABEL.md               # Whitelabel setup instructions
├── README.md                          # This file
│
├── aetherpay-web/                    # Marketing website (Next.js)
│   ├── app/                          # App router
│   ├── components/                   # React components
│   ├── public/                       # Static assets
│   └── package.json
│
├── payment-orchestrator/
│   ├── backend/                      # Node.js API
│   │   ├── src/
│   │   │   ├── adapters/            # Payment gateway adapters
│   │   │   │   └── AetherPayAdapter.ts
│   │   │   ├── services/            # Business logic
│   │   │   │   └── aetherPayService.ts
│   │   │   ├── routes/              # API endpoints
│   │   │   │   └── aetherpay.routes.ts
│   │   │   └── middleware/          # Express middleware
│   │   ├── .env                     # Environment configuration
│   │   └── package.json
│   │
│   └── frontend/                     # React dashboard
│       ├── src/
│       ├── public/
│       └── package.json
│
└── packages/
    └── database/                     # Prisma schema & migrations
        ├── prisma/
        │   └── schema.prisma
        └── package.json
```

---

## 🔄 Environment Variables

### Backend (`.env`)
```env
# Server
PORT=8888
NODE_ENV=development

# Database
DATABASE_URL="postgresql://..."

# Cache
REDIS_URL="redis://localhost:6379"

# Security  
JWT_SECRET="super-secret-key"
ENCRYPTION_KEY="32-byte-hex-string"

# AetherPay Gateway
AETHERPAY_API_URL="https://gateway.aetherpay.co"
AETHERPAY_BASE_URL="https://api.aetherpay.co"
AETHERPAY_PUBLIC_KEY="your_key_here"
AETHERPAY_PRIVATE_KEY="your_secret_here"
```

---

## 📊 Monitoring & Analytics

### Metrics Tracked
- Payment success rate
- Average response time
- Webhook delivery success
- Error rate by type
- Transaction volume

### Logs
- Request/response logging
- Error tracking with context
- Payment transaction history
- Webhook delivery logs

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/your-feature`
3. Make your changes
4. Run tests: `npm test`
5. Commit: `git commit -am 'Add feature'`
6. Push: `git push origin feature/your-feature`
7. Submit a pull request

---

## 📝 License

This project is proprietary. All rights reserved.

---

## 🆘 Support

For integration questions, see:
- [AETHERPAY_INTEGRATION_GUIDE.md](./AETHERPAY_INTEGRATION_GUIDE.md) - API Reference
- [DEPLOYMENT.md](./DEPLOYMENT.md) - Deployment Instructions
- [SETUP_WHITELABEL.md](./SETUP_WHITELABEL.md) - Complete Setup Guide

---

## 📞 Contact

- **Website**: https://aetherpay.com
- **Support**: support@aetherpay.com
- **Status**: https://status.aetherpay.com

---

**Last Updated**: 2025-01-27  
**Version**: 1.0.0  
**Status**: ✅ Production Ready
