# OutBounce - Email Verification Platform

## Project Overview

**OutBounce** is an advanced email verification and list cleaning SaaS platform — a direct competitor to NeverBounce, built to surpass it with AI-powered features, better accuracy, and modern architecture.

**Tagline:** *"Beyond Bounce — Verify Smarter"*

---

## Table of Contents

1. [What is Email Verification?](#1-what-is-email-verification)
2. [NeverBounce Feature Analysis](#2-neverbounce-feature-analysis)
3. [OutBounce Feature Set](#3-outbounce-feature-set)
4. [Technical Architecture](#4-technical-architecture)
5. [Email Verification Pipeline (How It Works)](#5-email-verification-pipeline)
6. [Difficulty Assessment](#6-difficulty-assessment)
7. [Tech Stack](#7-tech-stack)
8. [Database Schema](#8-database-schema)
9. [API Design](#9-api-design)
10. [Development Phases & Timeline](#10-development-phases--timeline)
11. [Infrastructure & Cost](#11-infrastructure--cost)
12. [Risks & Challenges](#12-risks--challenges)
13. [How We Beat NeverBounce](#13-how-we-beat-neverbounce)
14. [Team Requirements](#14-team-requirements)
15. [Revenue Model](#15-revenue-model)

---

## 1. What is Email Verification?

Email verification is the process of checking whether an email address is **real, active, and able to receive emails** — without actually sending an email to it.

### Why Businesses Need This

| Problem | Impact |
|---------|--------|
| Sending to invalid emails | Emails bounce, damaging sender reputation |
| High bounce rate (>2%) | Email providers (Gmail, Yahoo) block your domain |
| Spam traps | Can get your entire domain permanently blacklisted |
| Disposable emails | Fake sign-ups, wasted resources |
| Catch-all domains | Uncertain deliverability, wasted sends |

### Who Are The Customers?

- Email marketing companies
- SaaS platforms (sign-up verification)
- E-commerce businesses
- Lead generation companies
- CRM platforms
- Recruitment platforms
- Any business that collects email addresses

---

## 2. NeverBounce Feature Analysis

### What NeverBounce Offers

| Feature | Description |
|---------|-------------|
| Single Email Verification | Verify one email via dashboard or API |
| Bulk List Cleaning | Upload CSV, verify thousands of emails |
| Real-Time API | Verify at point-of-entry (sign-up forms) |
| JavaScript Widget | Embed verification in web forms |
| Automated Sync | Connect to ESP, auto-clean lists daily |
| 85+ Integrations | Mailchimp, HubSpot, SendGrid, Zapier, etc. |
| Webhook Notifications | Get notified when bulk jobs complete |
| Result Categories | Valid, Invalid, Accept-All, Disposable, Unknown |
| 20+ Step Verification | Proprietary multi-step cleaning process |

### NeverBounce Result Categories

| Code | Category | Meaning |
|------|----------|---------|
| 0 | **Valid** | Mailbox exists, accepts mail |
| 1 | **Invalid** | Mailbox does not exist, will hard bounce |
| 2 | **Disposable** | Temporary/throwaway email provider |
| 3 | **Accept-All** | Domain accepts all emails (catch-all) |
| 4 | **Unknown** | Could not determine (server unresponsive) |

### NeverBounce Pricing

| Volume | Price Per Email |
|--------|----------------|
| Up to 10,000 | $0.008 |
| Up to 100,000 | $0.005 |
| Up to 250,000 | $0.004 |
| Up to 1,000,000 | $0.003 |
| 1,000,000+ | Custom |

### NeverBounce Weaknesses (Our Opportunity)

1. **No confidence scoring** — just 5 rigid categories
2. **Catch-all emails are a dead end** — marked "Accept-All" with no further insight
3. **No email activity prediction** — can't tell if a valid email is actually active
4. **No typo auto-correction** — doesn't suggest fixes for typos
5. **No inbox placement prediction** — doesn't tell you if email will land in spam
6. **Dated UI** — functional but not modern
7. **No self-hosted option** — enterprises can't run it on their own infrastructure
8. **Polling-based bulk status** — no real-time progress updates

---

## 3. OutBounce Feature Set

### Core Features (Matching NeverBounce)

| Feature | Priority | Description |
|---------|----------|-------------|
| Single Email Verification | P0 | Verify one email instantly |
| Bulk List Cleaning | P0 | Upload CSV/Excel, verify in bulk |
| REST API | P0 | Full API for programmatic access |
| API Key Management | P0 | Create, rotate, revoke API keys |
| User Dashboard | P0 | View results, history, analytics |
| Result Categories | P0 | Valid, Invalid, Disposable, Catch-All, Unknown, Risky |
| Credit System | P0 | Pay-per-verification model |
| Webhook Notifications | P1 | Notify when bulk jobs complete |
| JavaScript Widget | P1 | Embed in web forms for real-time verification |
| Integrations | P2 | Mailchimp, HubSpot, SendGrid, etc. |
| Automated Sync | P2 | Auto-clean connected ESP lists |

### Advanced Features (Beating NeverBounce)

| Feature | Priority | Description |
|---------|----------|-------------|
| **Confidence Score (0-100)** | P1 | Not just valid/invalid — a numeric confidence score |
| **AI Catch-All Resolver** | P1 | ML model to predict if catch-all emails are real |
| **Email Activity Score** | P2 | Predict how active/engaged a mailbox is |
| **Smart Typo Correction** | P1 | Auto-suggest: `gmial.com` → `gmail.com` |
| **Inbox Placement Prediction** | P2 | Will your email land in inbox or spam? |
| **Domain Health Dashboard** | P2 | Monitor domain reputation over time |
| **Real-Time WebSocket Progress** | P1 | Live progress bar for bulk verification |
| **Breach Detection** | P3 | Flag emails found in known data breaches |
| **Self-Hosted Edition** | P3 | Docker-based deployment for enterprises |
| **Spam Trap Detection** | P1 | Identify known spam trap addresses |
| **Free Tier with Limits** | P0 | 100 free verifications/month to attract users |

### Result Categories (Extended)

| Code | Category | Confidence | Description |
|------|----------|------------|-------------|
| 0 | **Valid** | 95-100 | Verified mailbox exists and accepts mail |
| 1 | **Invalid** | 95-100 | Mailbox does not exist |
| 2 | **Disposable** | 99-100 | Known disposable/temporary email provider |
| 3 | **Accept-All** | 40-70 | Catch-all domain, individual mailbox unverifiable |
| 4 | **Unknown** | 0-30 | Server unresponsive after multiple retries |
| 5 | **Risky** | 50-80 | Valid but risky (role-based, full mailbox, etc.) |
| 6 | **Spam Trap** | 90-100 | Known or suspected spam trap address |

---

## 4. Technical Architecture

### High-Level System Design

```
                           ┌─────────────────────┐
                           │     CDN / Edge       │
                           │   (Cloudflare)       │
                           └──────────┬──────────┘
                                      │
                           ┌──────────▼──────────┐
                           │    Load Balancer     │
                           │    (Nginx/Traefik)   │
                           └──────────┬──────────┘
                                      │
                    ┌─────────────────┼─────────────────┐
                    │                 │                   │
          ┌─────────▼───────┐ ┌──────▼────────┐ ┌──────▼────────┐
          │   Web Frontend  │ │   API Server  │ │  API Server   │
          │   (Next.js)     │ │   Instance 1  │ │  Instance 2   │
          │                 │ │   (Fastify)   │ │  (Fastify)    │
          └─────────────────┘ └──────┬────────┘ └──────┬────────┘
                                     │                  │
                              ┌──────▼──────────────────▼──────┐
                              │          Message Queue          │
                              │     (Redis + BullMQ)            │
                              └──────┬──────────────────┬──────┘
                                     │                  │
                    ┌────────────────┼──────────────────┼────────────────┐
                    │                │                  │                │
          ┌─────────▼───────┐ ┌─────▼────────┐ ┌─────▼────────┐ ┌────▼─────────┐
          │  SMTP Worker 1  │ │ SMTP Worker 2│ │ SMTP Worker 3│ │ SMTP Worker N│
          │  (Verifier)     │ │ (Verifier)   │ │ (Verifier)   │ │ (Verifier)   │
          └─────────┬───────┘ └─────┬────────┘ └─────┬────────┘ └────┬─────────┘
                    │               │                 │               │
                    └───────────────┼─────────────────┼───────────────┘
                                    │                 │
                              ┌─────▼─────┐   ┌──────▼──────┐
                              │ IP Pool   │   │ IP Pool     │
                              │ Manager   │   │ Health Mon. │
                              └───────────┘   └─────────────┘
                                    │
                    ┌───────────────┼───────────────────┐
                    │               │                   │
          ┌─────────▼───────┐ ┌────▼──────┐ ┌─────────▼─────────┐
          │   PostgreSQL    │ │   Redis   │ │  Object Storage   │
          │   (Primary DB)  │ │  (Cache)  │ │  (S3/MinIO)       │
          └─────────────────┘ └───────────┘ └───────────────────┘
```

### Component Breakdown

#### Frontend (Next.js Application)
```
frontend/
├── app/
│   ├── (auth)/
│   │   ├── login/
│   │   ├── register/
│   │   └── forgot-password/
│   ├── (dashboard)/
│   │   ├── verify/              # Single email verification
│   │   ├── bulk/                # Bulk upload & results
│   │   ├── api-keys/            # API key management
│   │   ├── history/             # Verification history
│   │   ├── analytics/           # Charts & statistics
│   │   ├── billing/             # Credits & payment
│   │   ├── integrations/        # Connected services
│   │   └── settings/            # Account settings
│   ├── (marketing)/
│   │   ├── page.tsx             # Landing page
│   │   ├── pricing/
│   │   ├── docs/                # API documentation
│   │   └── blog/
│   └── api/                     # Next.js API routes (BFF)
├── components/
├── lib/
└── hooks/
```

#### Backend API Server
```
backend/
├── src/
│   ├── routes/
│   │   ├── auth.routes.ts       # Login, register, OAuth
│   │   ├── verify.routes.ts     # Single verification endpoint
│   │   ├── bulk.routes.ts       # Bulk upload, status, download
│   │   ├── apikey.routes.ts     # API key CRUD
│   │   ├── billing.routes.ts    # Credits, Stripe webhooks
│   │   ├── webhook.routes.ts    # User webhook management
│   │   └── admin.routes.ts      # Admin panel routes
│   ├── services/
│   │   ├── verification.service.ts
│   │   ├── bulk.service.ts
│   │   ├── billing.service.ts
│   │   ├── cache.service.ts
│   │   └── webhook.service.ts
│   ├── middleware/
│   │   ├── auth.middleware.ts
│   │   ├── apikey.middleware.ts
│   │   ├── ratelimit.middleware.ts
│   │   └── credits.middleware.ts
│   ├── queue/
│   │   ├── producer.ts          # Enqueue verification jobs
│   │   └── consumer.ts          # Process verification jobs
│   └── utils/
└── prisma/
    └── schema.prisma
```

#### Verification Engine (Core)
```
engine/
├── src/
│   ├── pipeline/
│   │   ├── index.ts             # Orchestrator — runs all steps
│   │   ├── syntax.ts            # Step 1: RFC 5322 validation
│   │   ├── disposable.ts        # Step 2: Disposable email check
│   │   ├── dns.ts               # Step 3: DNS/MX record lookup
│   │   ├── role-based.ts        # Step 4: Role account detection
│   │   ├── typo.ts              # Step 5: Typo detection & suggestion
│   │   ├── smtp.ts              # Step 6: SMTP verification (core)
│   │   ├── catch-all.ts         # Step 7: Catch-all detection
│   │   └── scoring.ts           # Step 8: Confidence scoring
│   ├── smtp/
│   │   ├── connection.ts        # SMTP connection manager
│   │   ├── pool.ts              # Connection pool
│   │   ├── ip-rotator.ts        # IP rotation logic
│   │   └── provider-handlers/
│   │       ├── gmail.ts         # Gmail-specific handling
│   │       ├── yahoo.ts         # Yahoo-specific handling
│   │       ├── outlook.ts       # Microsoft-specific handling
│   │       └── generic.ts       # Default SMTP handler
│   ├── data/
│   │   ├── disposable-domains.json    # 30,000+ disposable domains
│   │   ├── role-prefixes.json         # admin@, info@, etc.
│   │   ├── free-providers.json        # gmail, yahoo, outlook, etc.
│   │   └── typo-mappings.json         # Common domain typos
│   └── utils/
│       ├── dns-resolver.ts
│       ├── smtp-response-parser.ts
│       └── retry.ts
```

---

## 5. Email Verification Pipeline

### Complete 12-Step Verification Process

Every email goes through these steps in order. Each step can short-circuit (skip remaining steps) if a definitive result is found.

```
INPUT: user@example.com
         │
         ▼
┌─── STEP 1: SYNTAX VALIDATION ───────────────────────────────┐
│ Check RFC 5322 compliance                                    │
│ - Valid characters (a-z, 0-9, ._%+-)                        │
│ - Has exactly one @ symbol                                   │
│ - Domain part has valid format                               │
│ - Not too long (max 254 chars total, 64 local, 253 domain)  │
│ - No consecutive dots, doesn't start/end with dot            │
│ FAIL → Return INVALID (confidence: 100)                      │
└──────────────────────────────────────────────────────────────┘
         │ PASS
         ▼
┌─── STEP 2: TYPO DETECTION ──────────────────────────────────┐
│ Check domain against common typos                            │
│ - gmial.com → gmail.com                                     │
│ - yaho.com → yahoo.com                                      │
│ - hotmal.com → hotmail.com                                   │
│ - outlok.com → outlook.com                                   │
│ Uses Levenshtein distance algorithm                          │
│ MATCH → Return suggestion alongside verification             │
└──────────────────────────────────────────────────────────────┘
         │
         ▼
┌─── STEP 3: DISPOSABLE EMAIL CHECK ──────────────────────────┐
│ Check domain against 30,000+ known disposable providers      │
│ - mailinator.com, guerrillamail.com, 10minutemail.com, etc. │
│ - Also check for newly created disposable domains            │
│ MATCH → Return DISPOSABLE (confidence: 99)                   │
└──────────────────────────────────────────────────────────────┘
         │ NOT DISPOSABLE
         ▼
┌─── STEP 4: ROLE-BASED ACCOUNT CHECK ────────────────────────┐
│ Check local part against known role prefixes                 │
│ - admin@, info@, support@, sales@, contact@, noreply@       │
│ - webmaster@, postmaster@, abuse@, security@                 │
│ MATCH → Flag as RISKY (continue verification)                │
└──────────────────────────────────────────────────────────────┘
         │
         ▼
┌─── STEP 5: FREE PROVIDER CHECK ─────────────────────────────┐
│ Identify if email is from a free provider                    │
│ - gmail.com, yahoo.com, outlook.com, hotmail.com            │
│ - aol.com, protonmail.com, icloud.com, mail.com             │
│ FLAG → Tag as free_provider (informational)                  │
└──────────────────────────────────────────────────────────────┘
         │
         ▼
┌─── STEP 6: DNS MX RECORD LOOKUP ────────────────────────────┐
│ Query DNS for MX records of the domain                       │
│ - dig MX example.com                                         │
│ - Check if MX records exist                                  │
│ - Check if MX hostnames resolve to valid IPs                 │
│ - Record mail server priority order                          │
│ NO MX RECORDS → Return INVALID (confidence: 98)              │
│ MX DOESN'T RESOLVE → Return INVALID (confidence: 95)         │
└──────────────────────────────────────────────────────────────┘
         │ MX EXISTS
         ▼
┌─── STEP 7: SMTP CONNECTION TEST ────────────────────────────┐
│ Connect to highest-priority MX server on port 25             │
│ - TCP connection with 10-second timeout                      │
│ - Wait for 220 banner                                        │
│ CONNECTION FAILED → Retry next MX server                     │
│ ALL FAILED → Return UNKNOWN (confidence: 10)                 │
└──────────────────────────────────────────────────────────────┘
         │ CONNECTED
         ▼
┌─── STEP 8: SMTP HANDSHAKE ──────────────────────────────────┐
│ EHLO verification.outbounce.com                              │
│ MAIL FROM:<verify@outbounce.com>                             │
│ - Parse server capabilities (STARTTLS, SIZE, etc.)           │
│ REJECTED → Try HELO fallback                                 │
│ STILL REJECTED → Return UNKNOWN (confidence: 15)             │
└──────────────────────────────────────────────────────────────┘
         │ ACCEPTED
         ▼
┌─── STEP 9: CATCH-ALL DETECTION ─────────────────────────────┐
│ RCPT TO:<random-nonexistent-12345@example.com>               │
│ - Send RCPT TO for a guaranteed-fake address                 │
│ - If server returns 250 OK → Domain is catch-all             │
│ CATCH-ALL → Flag as ACCEPT_ALL, continue with lower conf.    │
│ REJECTED → Domain is NOT catch-all (good — more precise)     │
└──────────────────────────────────────────────────────────────┘
         │
         ▼
┌─── STEP 10: RECIPIENT VERIFICATION ─────────────────────────┐
│ RCPT TO:<user@example.com>                                   │
│ - The actual mailbox check                                   │
│ - Parse response code:                                       │
│   250 → Mailbox exists → VALID                               │
│   251 → User not local, will forward → VALID (lower conf.)   │
│   252 → Cannot verify, but will attempt delivery → UNKNOWN   │
│   450 → Mailbox busy/temporarily unavailable → RETRY         │
│   451 → Local error in processing → RETRY                    │
│   452 → Insufficient storage → VALID but RISKY               │
│   550 → Mailbox not found → INVALID                          │
│   551 → User not local → INVALID                             │
│   552 → Exceeded storage → VALID but RISKY                   │
│   553 → Mailbox name not allowed → INVALID                   │
│   554 → Transaction failed → UNKNOWN                         │
└──────────────────────────────────────────────────────────────┘
         │
         ▼
┌─── STEP 11: SPAM TRAP CHECK ────────────────────────────────┐
│ Cross-reference against known spam trap databases            │
│ - Pristine spam traps (never belonged to real person)        │
│ - Recycled spam traps (abandoned emails re-used as traps)    │
│ MATCH → Return SPAM_TRAP (confidence: 90)                    │
└──────────────────────────────────────────────────────────────┘
         │
         ▼
┌─── STEP 12: CONFIDENCE SCORING ─────────────────────────────┐
│ Aggregate all signals into final score (0-100)               │
│ Factors:                                                     │
│ - SMTP response code and timing                              │
│ - Domain age and reputation                                  │
│ - Provider type (enterprise vs free vs catch-all)            │
│ - Role-based flag                                            │
│ - Historical data (if we've seen this email before)          │
│                                                              │
│ OUTPUT: { result, confidence, sub_status, suggestion }       │
└──────────────────────────────────────────────────────────────┘
         │
         ▼
OUTPUT:
{
  "email": "user@example.com",
  "result": "valid",
  "confidence": 97,
  "sub_status": null,
  "is_free_provider": false,
  "is_role_based": false,
  "is_catch_all": false,
  "is_disposable": false,
  "mx_found": true,
  "mx_record": "mx1.example.com",
  "smtp_provider": "Google Workspace",
  "suggestion": null,
  "verified_at": "2026-02-18T12:00:00Z"
}
```

---

## 6. Difficulty Assessment

### Easy Components (1-2 days each)

| # | Component | Time | Details |
|---|-----------|------|---------|
| 1 | Syntax Validator | 1 day | RFC 5322 regex + edge cases |
| 2 | Disposable Email Detector | 1 day | Load 30K+ domains into Set, check membership |
| 3 | Role-Based Detector | 0.5 day | Match against ~50 known prefixes |
| 4 | Free Provider Detector | 0.5 day | Match against ~200 free email providers |
| 5 | Typo Suggester | 2 days | Levenshtein distance against common domains |
| 6 | DNS/MX Resolver | 2 days | Standard DNS library, parse MX records |

**Total Easy: ~7 days**

### Medium Components (3-7 days each)

| # | Component | Time | Details |
|---|-----------|------|---------|
| 7 | User Auth System | 5 days | Register, login, OAuth, password reset, JWT |
| 8 | Dashboard UI | 7 days | Single verify page, results display, history |
| 9 | API Key Management | 3 days | Generate, list, revoke, rate-limit per key |
| 10 | CSV Upload & Parsing | 3 days | Handle various CSV formats, large files |
| 11 | Job Queue System | 5 days | BullMQ setup, workers, retry logic |
| 12 | Result Storage & Download | 3 days | Store results in DB, generate CSV downloads |
| 13 | Credit/Billing System | 7 days | Stripe integration, credit deduction, invoices |
| 14 | Webhook System | 3 days | Register URLs, send POST on job completion |
| 15 | API Rate Limiting | 2 days | Per-user, per-plan, sliding window |
| 16 | Caching Layer | 3 days | Cache recent verifications, TTL-based expiry |
| 17 | Landing Page & Marketing Site | 5 days | Hero, pricing, features, docs |

**Total Medium: ~46 days**

### Hard Components (7-15 days each)

| # | Component | Time | Details |
|---|-----------|------|---------|
| 18 | SMTP Verification Engine | 20 days | Core SMTP connection, handshake, RCPT TO check |
| 19 | Connection Pool Manager | 7 days | Manage 1000s of concurrent SMTP connections |
| 20 | IP Rotation System | 12 days | Pool of IPs, health tracking, auto-rotation |
| 21 | Catch-All Detection | 5 days | Fake address probing, false positive handling |
| 22 | Gmail Handler | 10 days | Gmail-specific anti-verification countermeasures |
| 23 | Yahoo Handler | 8 days | Yahoo greylisting, rate limiting handling |
| 24 | Outlook/Microsoft Handler | 8 days | Microsoft-specific SMTP behavior |
| 25 | Unknown Retry System | 5 days | Retry up to 75x with exponential backoff |
| 26 | IP Reputation Monitor | 7 days | Track blacklist status, auto-retire bad IPs |
| 27 | Confidence Scoring Model | 10 days | ML model aggregating all signals |

**Total Hard: ~92 days**

### Very Hard (Ongoing)

| # | Component | Time | Details |
|---|-----------|------|---------|
| 28 | AI Catch-All Resolver | 15+ days | ML model to predict real vs fake catch-all |
| 29 | Scale to 10K emails/min | Ongoing | Distributed workers, optimization |
| 30 | 97%+ Accuracy | Months | Constant tuning, provider-specific fixes |
| 31 | 80+ Integrations | 160+ days | Each integration = ~2-5 days |

---

## 7. Tech Stack

### Recommended Stack

| Layer | Technology | Alternatives | Why This Choice |
|-------|-----------|-------------|-----------------|
| **Frontend** | Next.js 15 + TypeScript | Nuxt.js, SvelteKit | Best React meta-framework, SSR, API routes |
| **UI Library** | Tailwind CSS + shadcn/ui | Material UI, Chakra | Fast development, beautiful components |
| **Backend API** | Node.js + Fastify | Express, NestJS, Python FastAPI | 2x faster than Express, TypeScript native |
| **SMTP Engine** | Node.js (net module) or Go | Python smtplib | Node for consistency; Go for raw performance |
| **Database** | PostgreSQL 16 | MySQL, MongoDB | ACID, JSON support, best for relational data |
| **ORM** | Prisma | Drizzle, TypeORM, Knex | Type-safe, great DX, migrations |
| **Cache** | Redis 7 | Memcached | Pub/sub, sorted sets, rate limiting |
| **Job Queue** | BullMQ | Bee-Queue, Agenda | Redis-based, reliable, battle-tested |
| **File Storage** | AWS S3 / MinIO | Azure Blob, GCS | S3 is standard; MinIO for self-hosted |
| **Auth** | NextAuth.js / Lucia | Clerk, Auth0 | Free, flexible, self-hosted |
| **Payments** | Stripe | Paddle, LemonSqueezy | Best APIs, credit-based billing support |
| **Email (transactional)** | Resend / Postmark | SendGrid, SES | Modern API, great deliverability |
| **Monitoring** | Prometheus + Grafana | Datadog, New Relic | Free, powerful, IP health dashboards |
| **DNS Resolution** | dns module (Node.js) | dig CLI, dnspython | Native, fast, no external dependency |
| **Deployment** | Docker + VPS (Hetzner) | AWS, Vercel, Railway | Cost-effective for IP pool management |
| **CI/CD** | GitHub Actions | GitLab CI, CircleCI | Free for public repos, great integration |

### Why NOT Serverless?

Email verification requires **persistent SMTP connections** and **dedicated IPs**. Serverless (AWS Lambda, Vercel Functions) cannot:
- Maintain long-lived TCP connections
- Use dedicated static IPs (needed for reputation)
- Run background workers continuously

**We need VPS/dedicated servers** for the SMTP engine. The API and frontend can be serverless/edge if needed.

---

## 8. Database Schema

### Core Tables

```sql
-- Users
CREATE TABLE users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email           VARCHAR(255) UNIQUE NOT NULL,
    password_hash   VARCHAR(255),
    name            VARCHAR(255),
    company         VARCHAR(255),
    plan            VARCHAR(50) DEFAULT 'free',  -- free, starter, pro, enterprise
    credits         INTEGER DEFAULT 100,          -- free tier: 100 credits
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- API Keys
CREATE TABLE api_keys (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID REFERENCES users(id) ON DELETE CASCADE,
    key_hash        VARCHAR(255) UNIQUE NOT NULL,  -- hashed API key
    key_prefix      VARCHAR(10) NOT NULL,           -- first 8 chars for display
    name            VARCHAR(255),
    permissions     JSONB DEFAULT '["verify"]',
    rate_limit      INTEGER DEFAULT 100,            -- requests per minute
    is_active       BOOLEAN DEFAULT true,
    last_used_at    TIMESTAMPTZ,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Single Verification Results
CREATE TABLE verifications (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID REFERENCES users(id),
    email           VARCHAR(255) NOT NULL,
    result          VARCHAR(20) NOT NULL,           -- valid, invalid, disposable, etc.
    confidence      SMALLINT NOT NULL,              -- 0-100
    sub_status      VARCHAR(50),                    -- mailbox_full, role_based, etc.
    is_free_provider BOOLEAN DEFAULT false,
    is_role_based   BOOLEAN DEFAULT false,
    is_catch_all    BOOLEAN DEFAULT false,
    is_disposable   BOOLEAN DEFAULT false,
    mx_found        BOOLEAN,
    mx_record       VARCHAR(255),
    smtp_provider   VARCHAR(100),
    suggestion      VARCHAR(255),                   -- typo suggestion
    response_time   INTEGER,                        -- ms
    source          VARCHAR(20) DEFAULT 'api',      -- api, dashboard, bulk, widget
    created_at      TIMESTAMPTZ DEFAULT NOW(),

    -- Index for cache lookups
    INDEX idx_email_recent (email, created_at DESC)
);

-- Bulk Jobs
CREATE TABLE bulk_jobs (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID REFERENCES users(id),
    filename        VARCHAR(255) NOT NULL,
    file_url        VARCHAR(500),                   -- S3 URL of uploaded file
    total_count     INTEGER NOT NULL,
    processed_count INTEGER DEFAULT 0,
    valid_count     INTEGER DEFAULT 0,
    invalid_count   INTEGER DEFAULT 0,
    disposable_count INTEGER DEFAULT 0,
    catch_all_count INTEGER DEFAULT 0,
    unknown_count   INTEGER DEFAULT 0,
    risky_count     INTEGER DEFAULT 0,
    duplicate_count INTEGER DEFAULT 0,
    status          VARCHAR(20) DEFAULT 'pending',  -- pending, processing, completed, failed
    result_file_url VARCHAR(500),                    -- S3 URL of result CSV
    started_at      TIMESTAMPTZ,
    completed_at    TIMESTAMPTZ,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Bulk Job Emails (individual results within a bulk job)
CREATE TABLE bulk_job_emails (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id          UUID REFERENCES bulk_jobs(id) ON DELETE CASCADE,
    email           VARCHAR(255) NOT NULL,
    result          VARCHAR(20),
    confidence      SMALLINT,
    sub_status      VARCHAR(50),
    is_free_provider BOOLEAN,
    is_role_based   BOOLEAN,
    is_catch_all    BOOLEAN,
    is_disposable   BOOLEAN,
    suggestion      VARCHAR(255),
    verified_at     TIMESTAMPTZ
);

-- Credit Transactions
CREATE TABLE credit_transactions (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID REFERENCES users(id),
    amount          INTEGER NOT NULL,               -- positive = add, negative = deduct
    type            VARCHAR(30) NOT NULL,            -- purchase, verification, refund, bonus
    description     VARCHAR(255),
    reference_id    VARCHAR(255),                    -- Stripe payment ID, job ID, etc.
    balance_after   INTEGER NOT NULL,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Webhooks
CREATE TABLE webhooks (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID REFERENCES users(id),
    url             VARCHAR(500) NOT NULL,
    events          JSONB DEFAULT '["bulk.completed"]',
    secret          VARCHAR(255) NOT NULL,           -- for signature verification
    is_active       BOOLEAN DEFAULT true,
    last_triggered  TIMESTAMPTZ,
    failure_count   INTEGER DEFAULT 0,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- IP Pool (for SMTP verification)
CREATE TABLE ip_pool (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ip_address      VARCHAR(45) NOT NULL UNIQUE,
    hostname        VARCHAR(255),
    provider        VARCHAR(100),                    -- Hetzner, OVH, etc.
    is_active       BOOLEAN DEFAULT true,
    health_score    SMALLINT DEFAULT 100,            -- 0-100
    total_checks    BIGINT DEFAULT 0,
    successful_checks BIGINT DEFAULT 0,
    last_used_at    TIMESTAMPTZ,
    blacklisted_on  JSONB DEFAULT '[]',              -- list of blacklists
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Verification Cache
CREATE TABLE verification_cache (
    email_hash      VARCHAR(64) PRIMARY KEY,         -- SHA-256 of email
    result          VARCHAR(20) NOT NULL,
    confidence      SMALLINT NOT NULL,
    full_result     JSONB NOT NULL,                  -- complete result object
    expires_at      TIMESTAMPTZ NOT NULL,            -- cache TTL
    created_at      TIMESTAMPTZ DEFAULT NOW()
);
```

---

## 9. API Design

### Authentication

All API requests require an API key passed as a header:
```
Authorization: Bearer nb_live_xxxxxxxxxxxxxxxxxxxx
```

### Endpoints

#### Single Email Verification
```
POST /api/v1/verify
Content-Type: application/json

{
  "email": "user@example.com"
}

Response 200:
{
  "success": true,
  "result": {
    "email": "user@example.com",
    "result": "valid",
    "confidence": 97,
    "sub_status": null,
    "flags": {
      "is_free_provider": true,
      "is_role_based": false,
      "is_catch_all": false,
      "is_disposable": false,
      "has_mx_record": true
    },
    "details": {
      "mx_record": "alt1.gmail-smtp-in.l.google.com",
      "smtp_provider": "Google",
      "domain_age_days": 9125
    },
    "suggestion": null,
    "credits_used": 1,
    "credits_remaining": 99
  }
}
```

#### Bulk Verification - Create Job
```
POST /api/v1/bulk/upload
Content-Type: multipart/form-data

file: emails.csv
column: email          (optional - specify which column contains emails)

Response 202:
{
  "success": true,
  "job": {
    "id": "job_abc123",
    "status": "pending",
    "total_count": 5000,
    "duplicate_count": 150,
    "billable_count": 4850,
    "estimated_time_seconds": 300,
    "created_at": "2026-02-18T12:00:00Z"
  }
}
```

#### Bulk Verification - Check Status
```
GET /api/v1/bulk/job/{job_id}

Response 200:
{
  "success": true,
  "job": {
    "id": "job_abc123",
    "status": "processing",
    "total_count": 5000,
    "processed_count": 3200,
    "progress_percent": 64,
    "results_summary": {
      "valid": 2100,
      "invalid": 800,
      "disposable": 50,
      "catch_all": 200,
      "unknown": 50,
      "risky": 0
    },
    "estimated_remaining_seconds": 108
  }
}
```

#### Bulk Verification - Download Results
```
GET /api/v1/bulk/job/{job_id}/download?format=csv

Response 200: (CSV file download)
email,result,confidence,sub_status,suggestion
user1@gmail.com,valid,98,,
bad@nonexistent.com,invalid,99,,
test@mailinator.com,disposable,100,,
```

#### WebSocket - Real-Time Progress
```
WS /api/v1/ws/bulk/{job_id}

Server sends:
{
  "event": "progress",
  "data": {
    "processed": 3201,
    "total": 5000,
    "latest_result": {
      "email": "john@example.com",
      "result": "valid"
    }
  }
}
```

#### Account & Credits
```
GET /api/v1/account              # Get account info + credit balance
GET /api/v1/account/usage        # Usage statistics
GET /api/v1/account/credits/history  # Credit transaction history
POST /api/v1/account/credits/purchase  # Buy credits (Stripe checkout)
```

#### API Keys
```
GET    /api/v1/api-keys          # List all API keys
POST   /api/v1/api-keys          # Create new API key
DELETE /api/v1/api-keys/{id}     # Revoke an API key
```

#### Webhooks
```
GET    /api/v1/webhooks          # List webhooks
POST   /api/v1/webhooks          # Register a webhook
PUT    /api/v1/webhooks/{id}     # Update webhook
DELETE /api/v1/webhooks/{id}     # Delete webhook
POST   /api/v1/webhooks/{id}/test  # Send test event
```

---

## 10. Development Phases & Timeline

### Phase 1: Foundation + Single Verification (Weeks 1-6)

**Goal:** A working product that can verify a single email with basic checks.

| Week | Tasks | Deliverable |
|------|-------|-------------|
| **Week 1** | Project setup, repo, CI/CD, Docker, database schema | Dev environment ready |
| **Week 2** | Verification engine: syntax, disposable, DNS/MX, role-based | Core engine (no SMTP) |
| **Week 3** | Basic SMTP verification engine (connect, handshake, RCPT TO) | SMTP verification working |
| **Week 4** | Backend API: auth, single verify endpoint, API keys | API functional |
| **Week 5** | Frontend: auth pages, single verify page, result display | UI working |
| **Week 6** | Typo detection, confidence scoring, testing, bug fixes | Phase 1 complete |

**Phase 1 Output:**
- Verify single emails via dashboard and API
- Results: Valid, Invalid, Disposable, Unknown, Risky
- Confidence score (0-100)
- User accounts with API keys
- 100 free verifications

---

### Phase 2: Bulk Verification + Billing (Weeks 7-12)

**Goal:** Users can upload CSV files and pay for verifications.

| Week | Tasks | Deliverable |
|------|-------|-------------|
| **Week 7** | BullMQ job queue, worker architecture | Queue system ready |
| **Week 8** | CSV upload, parsing, bulk job creation | Bulk upload working |
| **Week 9** | Bulk processing pipeline, progress tracking | Bulk verification running |
| **Week 10** | Result download (CSV), WebSocket progress, webhooks | Full bulk flow complete |
| **Week 11** | Stripe integration, credit system, pricing plans | Payments working |
| **Week 12** | Dashboard: history, analytics, billing page, testing | Phase 2 complete |

**Phase 2 Output:**
- Upload CSV with 10,000+ emails
- Real-time progress via WebSocket
- Download results as CSV
- Credit-based billing with Stripe
- Webhook notifications

---

### Phase 3: Scale + SMTP Hardening (Weeks 13-20)

**Goal:** Handle major email providers reliably, scale to thousands of verifications per minute.

| Week | Tasks | Deliverable |
|------|-------|-------------|
| **Week 13-14** | IP pool setup (20-50 IPs), rotation logic | IP infrastructure ready |
| **Week 15-16** | Gmail-specific SMTP handler, anti-detection | Gmail verification improved |
| **Week 17** | Yahoo + Outlook handlers | Major providers handled |
| **Week 18** | Catch-all detection, caching layer | Better accuracy |
| **Week 19** | Unknown retry system (up to 75 retries), connection pooling | Reliability improved |
| **Week 20** | IP health monitoring, blacklist detection, load testing | Phase 3 complete |

**Phase 3 Output:**
- 90%+ accuracy on Gmail, Yahoo, Outlook
- 5,000+ emails/minute throughput
- IP rotation with health monitoring
- Result caching (avoid re-verifying)

---

### Phase 4: Advanced Features (Weeks 21-28)

**Goal:** Features that differentiate us from NeverBounce.

| Week | Tasks | Deliverable |
|------|-------|-------------|
| **Week 21-22** | AI catch-all resolver (ML model) | Catch-all scoring |
| **Week 23-24** | Email activity scoring, domain health dashboard | Advanced analytics |
| **Week 25** | JavaScript embeddable widget | Widget for web forms |
| **Week 26** | API documentation site (interactive) | Developer docs |
| **Week 27** | Spam trap detection, enhanced risk scoring | Better risk detection |
| **Week 28** | Marketing site, SEO, landing pages, testing | Phase 4 complete |

---

### Phase 5: Integrations + Enterprise (Weeks 29-40)

**Goal:** Ecosystem and enterprise features.

| Week | Tasks | Deliverable |
|------|-------|-------------|
| **Week 29-32** | Top 10 integrations (Mailchimp, HubSpot, SendGrid, Zapier) | Core integrations |
| **Week 33-34** | Auto-sync feature (connect ESP, daily cleaning) | Automated cleaning |
| **Week 35-36** | Enterprise features: SSO, team management, audit logs | Enterprise tier |
| **Week 37-38** | Self-hosted Docker edition | Self-hosted option |
| **Week 39-40** | Additional integrations, polish, documentation | Phase 5 complete |

---

### Timeline Summary

| Phase | Duration | Cumulative |
|-------|----------|------------|
| Phase 1: MVP | 6 weeks | 6 weeks |
| Phase 2: Bulk + Billing | 6 weeks | 12 weeks (3 months) |
| Phase 3: Scale | 8 weeks | 20 weeks (5 months) |
| Phase 4: Advanced | 8 weeks | 28 weeks (7 months) |
| Phase 5: Enterprise | 12 weeks | 40 weeks (10 months) |

**With 2-3 full-time developers:**
- **Usable MVP:** 6 weeks
- **Revenue-ready product:** 3 months
- **Competitive product:** 5-7 months
- **Full-featured platform:** 10 months

**Solo developer:**
- Multiply all timelines by 2-2.5x
- MVP: 12-15 weeks
- Full product: 18-24 months

---

## 11. Infrastructure & Cost

### Development Phase (Months 1-3)

| Resource | Provider | Monthly Cost |
|----------|----------|-------------|
| Dev VPS (API + Workers) | Hetzner CX31 | $12 |
| PostgreSQL | Neon (free tier) | $0 |
| Redis | Upstash (free tier) | $0 |
| S3 Storage | Cloudflare R2 (free tier) | $0 |
| Domain | Cloudflare | ~$10/year |
| **Total** | | **~$12/month** |

### Production Phase (Months 3-6)

| Resource | Provider | Monthly Cost |
|----------|----------|-------------|
| API Servers (2x) | Hetzner CPX31 | $24 |
| SMTP Workers (2x) | Hetzner CPX21 | $14 |
| IP Pool (50 IPs) | Hetzner/OVH | $100-250 |
| PostgreSQL | Neon Pro / Supabase | $25 |
| Redis | Upstash Pro | $10 |
| S3 Storage | Cloudflare R2 | $5-15 |
| Monitoring | Grafana Cloud (free) | $0 |
| Email (transactional) | Resend | $0-20 |
| SSL/CDN | Cloudflare (free) | $0 |
| **Total** | | **~$180-340/month** |

### Scale Phase (Months 6-12)

| Resource | Provider | Monthly Cost |
|----------|----------|-------------|
| API Servers (3x) | Hetzner CPX41 | $60 |
| SMTP Workers (5x) | Hetzner CPX31 | $60 |
| IP Pool (100+ IPs) | Multiple providers | $300-600 |
| PostgreSQL (HA) | Managed | $50-100 |
| Redis Cluster | Managed | $30-50 |
| S3 Storage | Cloudflare R2 | $15-30 |
| Monitoring | Grafana Cloud | $0-30 |
| **Total** | | **~$500-900/month** |

---

## 12. Risks & Challenges

### Critical Risks

| Risk | Severity | Mitigation |
|------|----------|------------|
| **IP Blacklisting** | HIGH | Diverse IP pool, rotation, reputation monitoring |
| **Gmail blocking verifications** | HIGH | Provider-specific handlers, rate limiting, warm-up |
| **Low accuracy initially** | HIGH | Start with conservative results, improve over time |
| **Scaling SMTP connections** | MEDIUM | Connection pooling, async I/O, worker architecture |
| **Legal/compliance (GDPR)** | MEDIUM | Data processing agreements, EU data residency |
| **Competition (NeverBounce, ZeroBounce)** | MEDIUM | Better UX, unique features, competitive pricing |
| **Stripe fraud/abuse** | LOW | Credit validation, usage monitoring |

### Technical Challenges in Detail

#### 1. Gmail Verification
Gmail is the hardest provider to verify against:
- Aggressively rate-limits SMTP connections
- Uses CAPTCHAs for suspicious connections
- Blocks IPs that make too many verification attempts
- Response codes don't always accurately indicate mailbox status

**Strategy:** Use multiple IPs, slow rate per IP, learn Gmail's patterns, cache results aggressively.

#### 2. Catch-All Domains
~15% of business domains are catch-all. NeverBounce just marks them "Accept-All" — we can do better:
- Historical data: has this address been verified before?
- Pattern analysis: does user@ follow the company's naming pattern?
- ML model: predict likelihood of real mailbox based on multiple signals

#### 3. IP Pool Management
Each IP can typically make ~100-500 SMTP checks/hour per destination domain before hitting limits:
- Need automated health checks (is IP on any blacklist?)
- Need automated rotation (if IP health drops, switch it out)
- Need warm-up process for new IPs
- Need geographic diversity (IPs from different regions/providers)

---

## 13. How We Beat NeverBounce

| Their Weakness | Our Advantage |
|----------------|---------------|
| 5 rigid categories | **Confidence score (0-100)** for every email |
| Catch-all = dead end | **AI catch-all resolver** predicts real vs fake |
| No activity insight | **Email activity score** — how engaged is this mailbox? |
| No typo help | **Smart typo correction** — auto-suggest fixes |
| Polling-based bulk | **WebSocket real-time progress** |
| No spam prediction | **Inbox placement prediction** |
| No self-hosted | **Docker self-hosted edition** for enterprises |
| Dated UI | **Modern, fast, beautiful dashboard** |
| Starts at $0.008/email | **Start at $0.005/email** or freemium model |
| No free tier | **100 free verifications/month** |

---

## 14. Team Requirements

### Minimum Viable Team (2-3 people)

| Role | Responsibilities | Skills Needed |
|------|-----------------|---------------|
| **Full-Stack Dev (Lead)** | Architecture, API, SMTP engine, infrastructure | Node.js/Go, SMTP protocol, networking, DevOps |
| **Frontend Dev** | Dashboard, landing pages, widget | Next.js, React, Tailwind, WebSocket |
| **Part-time: DevOps/Infra** | Server management, IP pool, monitoring | Linux, Docker, Networking, DNS |

### Ideal Team (5-6 people)

| Role | Focus Area |
|------|-----------|
| Backend Lead | SMTP engine, verification pipeline |
| Backend Dev | API, queue, billing, integrations |
| Frontend Dev | Dashboard, marketing site, widget |
| DevOps Engineer | Infrastructure, IP pool, CI/CD, monitoring |
| ML Engineer (P4+) | Catch-all resolver, activity scoring |
| Designer (Part-time) | UI/UX, branding, marketing |

---

## 15. Revenue Model

### Pricing Plans

| Plan | Price | Credits/month | Features |
|------|-------|--------------|----------|
| **Free** | $0 | 100 | Single verify, API, dashboard |
| **Starter** | $29/mo | 5,000 | + Bulk upload, CSV download |
| **Pro** | $99/mo | 25,000 | + Webhooks, priority support, widget |
| **Business** | $249/mo | 100,000 | + Integrations, auto-sync, team seats |
| **Enterprise** | Custom | Unlimited | + SSO, self-hosted, dedicated IPs, SLA |

### Pay-As-You-Go (Additional Credits)

| Volume | Price Per Email |
|--------|----------------|
| 1 - 10,000 | $0.005 |
| 10,001 - 100,000 | $0.004 |
| 100,001 - 500,000 | $0.003 |
| 500,001 - 1,000,000 | $0.002 |
| 1,000,000+ | Custom |

### Revenue Projections (Conservative)

| Month | Users | Revenue |
|-------|-------|---------|
| Month 3 | 50 | $500-1,000 |
| Month 6 | 200 | $3,000-5,000 |
| Month 9 | 500 | $8,000-15,000 |
| Month 12 | 1,000 | $20,000-40,000 |

---

## Appendix A: Glossary

| Term | Definition |
|------|-----------|
| **MX Record** | DNS record specifying which mail server handles email for a domain |
| **SMTP** | Simple Mail Transfer Protocol — the protocol for sending emails |
| **RCPT TO** | SMTP command to specify the recipient — used to check if mailbox exists |
| **Catch-All** | A domain configured to accept email to ANY address @domain.com |
| **Disposable Email** | Temporary email services (Mailinator, 10MinuteMail) |
| **Greylisting** | Technique where mail servers temporarily reject first-time senders |
| **Bounce** | When an email can't be delivered and is returned to sender |
| **Hard Bounce** | Permanent delivery failure (mailbox doesn't exist) |
| **Soft Bounce** | Temporary delivery failure (mailbox full, server down) |
| **Spam Trap** | Email addresses used to identify and catch spammers |
| **ESP** | Email Service Provider (Mailchimp, SendGrid, etc.) |
| **IP Warm-Up** | Gradually increasing email volume from a new IP to build reputation |

---

## Appendix B: Useful Open-Source Resources

| Resource | URL | Use |
|----------|-----|-----|
| Disposable Email Domains | github.com/disposable-email-domains | 30K+ disposable domains list |
| email-validator (Python) | github.com/JoshData/python-email-validator | RFC 5322 validation reference |
| check-if-email-exists (Rust) | github.com/reacherhq/check-if-email-exists | Open-source email checker |
| Reacher | reacher.email | Open-source email verification (reference) |
| TrueMail (Go) | github.com/truemail-rb/truemail | Email validation library |

---

*Document Version: 1.0*
*Created: February 18, 2026*
*Project: OutBounce*
*Status: Planning Phase*
