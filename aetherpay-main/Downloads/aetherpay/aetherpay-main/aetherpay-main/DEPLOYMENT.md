# AetherPay Deployment Guide

This guide details how to deploy the entire AetherPay ecosystem (Marketing Site, Orchestrator App, Backend API, and Database) to a live production environment.

## 1. Prerequisites (The Stack)
To achieve a professional, high-performance setup, we recommend the following stack:
- **Frontend (Marketing & App)**: [Vercel](https://vercel.com) (Industry standard for Next.js).
- **Backend (Node.js API)**: [Railway](https://railway.app) or [AWS EC2](https://aws.amazon.com/ec2/).
- **Database (PostgreSQL)**: [Neon](https://neon.tech) (Serverless, scales automatically) or [AWS RDS](https://aws.amazon.com/rds/).
- **Domain**: Purchased via Namecheap or GoDaddy (e.g., `aetherpay.com`).

---

## 2. Database Setup (Neon)
1.  Go to [Neon.tech](https://neon.tech) and sign up.
2.  Create a new project named `aetherpay-production`.
3.  **Copy the Connection String** (Postgres URL). It will look like `postgres://user:pass@ep-xyz.aws.neon.tech/neondb`.
4.  Navigate to your `backend` folder and run migrations (if applicable) or ensure your backend connects to this URL.

---

## 3. Backend Deployment (Railway.app)
Railway is the easiest way to deploy Node.js APIs with HTTPS automatically configured.

1.  Connect your GitHub repository to Railway.
2.  Select the `payment-orchestrator/backend` directory as the root.
3.  **Environment Variables**:
    - `DATABASE_URL`: (Paste the Neon connection string from step 2).
    - `JWT_SECRET`: (Generate a secure random string).
    - `PORT`: `8080` (or whatever your app listens on).
    - `NODE_ENV`: `production`.
4.  **Deploy**. Railway will give you a URL (e.g., `aetherpay-backend.up.railway.app`).
5.  **Custom Domain** (Optional but recommended):
    - In Railway settings, add domain `api.aetherpay.com`.
    - Update your DNS CNAME record as instructed by Railway.

---

## 4. Orchestrator App Deployment (Vercel)
This is the dashboard where merchants log in.

1.  Go to [Vercel.com](https://vercel.com) -> "Add New Project".
2.  Import your GitHub repository.
3.  **Root Directory**: Select `payment-orchestrator/frontend`.
4.  **Environment Variables**:
    - `NEXT_PUBLIC_API_URL`: (Paste your Backend URL from Step 3, e.g., `https://api.aetherpay.com`).
5.  **Deploy**.
6.  **Domains**:
    - Map this project to `app.aetherpay.com` in Vercel settings.

---

## 5. Marketing Website Deployment (Vercel)
This is the public face (`www.aetherpay.com`).

1.  Go to Vercel -> "Add New Project".
2.  Import the same repo, but select `aetherpay-web` (the new folder we are creating) as the **Root Directory**.
3.  **Environment Variables**:
    - None usually needed for static marketing sites, unless you have a contact form backend.
4.  **Deploy**.
5.  **Domains**:
    - Map this project to `www.aetherpay.com` (and `aetherpay.com`).

---

## 6. Going Live Checklist
- [ ] **DNS Propagation**: Ensure `api.`, `app.`, and `www.` subdomains are resolving.
- [ ] **SSL/HTTPS**: Vercel/Railway handle this automatically.
- [ ] **Smoke Test**:
    1.  Go to `www.aetherpay.com`.
    2.  Click "Sign Up" -> Redirects to `app.aetherpay.com/signup`.
    3.  Create Account -> Check if data appears in Neon DB.
    4.  Log In -> View Dashboard.
    5.  Check "Recurring Payments" to ensure no test info remains.
- [ ] **Brand Check**: Ensure no "AetherPay" text is visible.
