# ShopCare AI — Full-Stack E-Commerce Support & Refund Platform

A full-stack e-commerce customer support and refund management application built with **React + Vite + TypeScript + Tailwind CSS**, **Express.js (TypeScript)**, **PostgreSQL + Prisma ORM**, **Gemini API (`@google/genai`)**, and **Docker Compose**.

---

## Features

- **Customer Portal:** Registration/login, order history & refund progress tracking, support ticket creation, and multi-turn AI chat with persisted conversation history.
- **Internal Support Dashboard:** Role-protected staff view with ticket search/filtering, status & priority updates, full order/chat context inspection, internal notes, and human-in-the-loop escalation review.
- **AI Support Agent & Local RAG:** Uses Gemini function calling (with a deterministic `MOCK_LLM=true` mode for offline/free evaluation) and local policy retrieval from [policies/return_policy.md](policies/return_policy.md).
- **Mandatory Guardrails:**
  - Server-side ownership & RBAC enforcement on every resource.
  - Missing `order_id` clarification before calling order/refund tools.
  - Category return-window enforcement (`electronics`: 7d, `apparel`: 14d, `home_kitchen`: 14d, `books`: 7d).
  - **₹5,000 Threshold:** Refunds above ₹5,000 are never auto-approved; they create an escalation for human review.
  - **Idempotency:** Duplicate refund requests with the same `Idempotency-Key` return the existing record without creating duplicate transactions.
  - **Prompt Injection Protection:** Attempts to override policies, authorization, or limits are blocked; backend services remain the final authority.

---

## Documentation & Diagrams

- [Architecture Diagram & Flow](docs/ARCHITECTURE.md)
- [Database Schema & ER Diagram](docs/DATABASE_SCHEMA.md)
- [5–10 Minute Demo Walkthrough Script](docs/DEMO_SCRIPT.md)
- **OpenAPI / Swagger UI:** `http://localhost:4000/api-docs` (raw JSON: `http://localhost:4000/api-docs.json`)

---

## Prerequisites

- **Docker & Docker Compose** (recommended for one-command setup), **OR**
- **Node.js 22+** and **PostgreSQL 16+** for local development.

---

## Environment Variables

Copy `.env.example` to `.env` (never commit `.env` or real secrets):

```bash
cp .env.example .env
```

| Variable | Description | Default / Example |
| :--- | :--- | :--- |
| `POSTGRES_USER` | PostgreSQL username | `support_user` |
| `POSTGRES_PASSWORD` | PostgreSQL password | `change_me_in_local_env` |
| `POSTGRES_DB` | PostgreSQL database name | `ecommerce_support` |
| `DATABASE_URL` | Prisma PostgreSQL connection string | `postgresql://support_user:...@localhost:5432/ecommerce_support?schema=public` |
| `PORT` | Backend HTTP port | `4000` |
| `JWT_SECRET` | Secret for signing JWT tokens | `replace_with_a_long_random_secret_string` |
| `GEMINI_API_KEY` | Google Gemini API key (optional if `MOCK_LLM=true`) | `your_gemini_api_key_here` |
| `GEMINI_MODEL` | Gemini model name | `gemini-flash-lite-latest` |
| `MOCK_LLM` | Use deterministic offline agent (`true`) or live Gemini (`false`) | `true` |
| `VITE_API_URL` | Backend API URL for frontend | `http://localhost:4000/api` |

---

## Quick Start (Docker Compose)

1. Create `.env` from `.env.example`.
2. Start PostgreSQL, Backend (auto-runs Prisma migrations), and Frontend:
   ```bash
   docker compose up --build -d
   ```
3. Seed the database with demo users, orders, and a sample ticket:
   ```bash
   docker compose exec backend npm run prisma:seed
   ```
4. Open the app:
   - **Frontend:** http://localhost:5173
   - **Backend Health:** http://localhost:4000/api/health
   - **Swagger API Docs:** http://localhost:4000/api-docs

---

## Local Development (Without Docker for App)

1. Ensure PostgreSQL is running and `DATABASE_URL` is set in `backend/.env` (or root `.env`).
2. **Backend:**
   ```bash
   npm --prefix backend install
   npm --prefix backend run prisma:generate
   npm --prefix backend run prisma:migrate -- --name init
   npm --prefix backend run prisma:seed
   npm --prefix backend run dev
   ```
3. **Frontend:**
   ```bash
   npm --prefix frontend install
   npm --prefix frontend run dev
   ```

---

## Seeded Demo Accounts & Orders

| Role | Name | Email | Password |
| :--- | :--- | :--- | :--- |
| Customer 1 | Shouryavi Awasthi | `shouryavi@example.com` | `Customer@123` |
| Customer 2 | Rishabh Raj | `rishabh@example.com` | `Customer@123` |
| Customer 3 | Ayushi Choyal | `ayushi@example.com` | `Customer@123` |
| Support Agent | Rishabh | `agent@shopcare.com` | `Agent@123` |
| Admin | Admin Lead | `admin@shopcare.com` | `Admin@123` |

**Seeded Orders:**
- `ORD-1001` (**Shouryavi Awasthi**): Wireless headphones (`electronics`, ₹2,499, delivered 3 days ago) — **Eligible for auto-refund**
- `ORD-1002` (**Shouryavi Awasthi**): Monitor (`electronics`, ₹18,500, delivered 2 days ago) — **Triggers > ₹5,000 human escalation**
- `ORD-1003` (**Rishabh Raj**): Mama Earth Face Wash (`personal_care`, ₹399, delivered 2 days ago) — **Eligible for auto-refund**
- `ORD-1004` (**Ayushi Choyal**): Blue Dress (`apparel`, ₹3,200, delivered 45 days ago) — **Expired return window**

---

## AI Agent & RAG Design

- **Framework Choice:** Direct `@google/genai` SDK with explicit tool declarations (`get_order_details`, `search_return_policy`, `process_refund`, `escalate_to_human`) rather than a heavy abstraction framework, keeping tool execution auditable and strictly scoped to the authenticated customer.
- **Local RAG:** [backend/src/services/policyRag.service.ts](backend/src/services/policyRag.service.ts) chunks [policies/return_policy.md](policies/return_policy.md) by `##` section headings and scores keyword matches so policy rules remain human-inspectable and zero-cost.
- **Deterministic Test Mode:** Setting `MOCK_LLM=true` routes turns through `runMockAgent` using the exact same backend tools and database guardrails.

---

## Running Automated Tests

Ensure PostgreSQL is reachable via `DATABASE_URL` and run:

```bash
npm --prefix backend test
```

This runs unit tests (`tests/policy.unit.test.ts`) and integration tests (`tests/supportWorkflow.integration.test.ts`) covering all 9 required scenarios: auth/RBAC, ticket & conversation persistence, missing order ID, eligible refund, expired return window, > ₹5,000 escalation, duplicate idempotency, prompt injection, and DB failure handling.
