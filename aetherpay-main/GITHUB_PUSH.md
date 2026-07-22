# Push to GitHub

## Quick Start

### 1. Configure Git (if first time)
```bash
git config --global user.name "Your Name"
git config --global user.email "your.email@example.com"
```

### 2. Initialize Repository
```bash
cd c:\Users\ASUS-PC\Downloads\aetherpay\aetherpay-main\aetherpay-main
git init
```

### 3. Add Remote
Replace `YOUR_ORG` and `YOUR_REPO` with your GitHub details:
```bash
git remote add origin https://github.com/YOUR_ORG/YOUR_REPO.git
```

Or if using SSH:
```bash
git remote add origin git@github.com:YOUR_ORG/YOUR_REPO.git
```

### 4. Add All Files
```bash
git add .
```

### 5. Create Initial Commit
```bash
git commit -m "AetherPay Payment Gateway - Production Ready

FEATURES:
- Complete REST API for payment processing
- DigiCash wrapped as AetherPay (hidden internally)
- HMAC-SHA256 authentication & signature verification
- Comprehensive merchant integration documentation
- Rate limiting & DDoS protection
- Webhook signature verification
- 13 transaction status codes & error handling
- Test cards for development
- Production-ready code structure

WHAT'S INCLUDED:
- /payment-orchestrator/backend - Express backend with DigiCash integration
- /aetherpay-web - Next.js merchant dashboard
- AETHERPAY_WRAPPED_DIGICASH.md - Complete API documentation
- AETHERPAY_MERCHANT_INTEGRATION_GUIDE.md - Merchant onboarding guide
- test-aetherpay-wrapper.mjs - Comprehensive integration tests

SECURITY:
- PCI DSS Level 1 Compliant
- TLS 1.2+ encryption
- HMAC-SHA256 signatures
- Rate limiting (100 req/min standard, 10 req/min sensitive)
- Webhook signature verification
- Private keys stored as env variables

READY FOR:
- Production deployment
- Merchant onboarding
- API integration testing
- Payment processing

See AETHERPAY_WRAPPED_DIGICASH.md for complete API documentation."
```

### 6. Set Default Branch
```bash
git branch -M main
```

### 7. Push to GitHub
```bash
git push -u origin main
```

---

## Create GitHub Repository

1. Go to [github.com/new](https://github.com/new)
2. **Repository name:** `aetherpay-payment-gateway`
3. **Description:** `AetherPay - DigiCash Wrapper Payment Gateway`
4. **Public/Private:** Choose based on your preference
5. **Initialize with:** Leave unchecked (already have files)
6. Click **Create repository**

---

## After First Push

### Verify Push
```bash
git log --oneline
git remote -v
```

### Update Remote (if you change it)
```bash
git remote set-url origin https://github.com/NEW_ORG/NEW_REPO.git
```

### Create GitHub Pages (Optional - for API docs)
```bash
git checkout --orphan gh-pages
git add .
git commit -m "GitHub Pages - AetherPay API Documentation"
git push -u origin gh-pages
```

Then in repository settings: Settings → Pages → Source → gh-pages branch

---

## Branch Strategy

```bash
# Create development branch
git checkout -b develop
git push -u origin develop

# Create feature branches
git checkout -b feature/new-endpoint
git commit -m "Add new endpoint"
git push -u origin feature/new-endpoint
# Then create Pull Request on GitHub
```

---

## Essential Files Already Prepared

✅ `.gitignore` - Excludes secrets, node_modules, build artifacts  
✅ `AETHERPAY_WRAPPED_DIGICASH.md` - Complete API documentation  
✅ `AETHERPAY_MERCHANT_INTEGRATION_GUIDE.md` - Merchant integration guide  
✅ `test-aetherpay-wrapper.mjs` - Integration tests  
✅ `package.json` - Dependencies configured  
✅ `tsconfig.json` - TypeScript configuration  

---

## Important Before Pushing

- [ ] Verify `.env` files are in `.gitignore` (they are excluded)
- [ ] Confirm no `*.key` or `*.pem` files in repository
- [ ] Check no credentials in code files
- [ ] Run `git status` to verify what will be pushed
- [ ] Test `node test-aetherpay-wrapper.mjs` passes before push
- [ ] Update `package.json` homepage/repository fields

---

## Update package.json

Edit `aetherpay-main/package.json` and add:

```json
{
  "name": "aetherpay-payment-gateway",
  "version": "1.0.0",
  "description": "AetherPay - DigiCash Wrapper Payment Gateway",
  "homepage": "https://github.com/YOUR_ORG/YOUR_REPO#readme",
  "repository": {
    "type": "git",
    "url": "https://github.com/YOUR_ORG/YOUR_REPO.git"
  },
  "bugs": {
    "url": "https://github.com/YOUR_ORG/YOUR_REPO/issues"
  }
}
```

---

## Troubleshooting

**Authentication Failed:**
```bash
git remote set-url origin https://GITHUB_TOKEN@github.com/YOUR_ORG/YOUR_REPO.git
```
Where `GITHUB_TOKEN` is your GitHub personal access token

**Already a Git Repository:**
```bash
rm -r .git
git init
git remote add origin https://github.com/YOUR_ORG/YOUR_REPO.git
```

**Need to Update Commit:**
```bash
git commit --amend -m "New message"
git push -f origin main  # Force push (use carefully!)
```

---

## Questions?

See [GitHub Docs - Adding Repository](https://docs.github.com/en/repositories/creating-and-managing-repositories/creating-a-repository-from-a-template)
