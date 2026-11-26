# Modular Atomic Sprint Plan

**Tech Stack:**
- **Frontend:** React + Vite, TypeScript, Tailwind CSS
- **Backend:** Express.js (TypeScript), Zod validation, Swagger/OpenAPI
- **Database & ORM:** PostgreSQL + Prisma ORM
- **AI / LLM:** Gemini API (`@google/genai`) + Local Policy RAG + `MOCK_LLM` test mode
- **Containerization:** Docker & Docker Compose

---

## Sprint 0: Project Scaffolding, Docker & Environment Setup
**Goal:** Establish a clean repository structure, containerized local environment, and baseline server healthcheck.

- **Tasks:**
  1. Create folder structure: `frontend/`, `backend/`, `policies/`, `docs/`.
  2. Configure `backend/` (Express.js + TypeScript, ESLint, structured logger like `pino` or `winston` with secret redaction).
  3. Configure `frontend/` (React + Vite + TypeScript + Tailwind CSS).
  4. Create `.env.example` with placeholder variables (`DATABASE_URL`, `JWT_SECRET`, `GEMINI_API_KEY`, `MOCK_LLM`, `PORT`, `VITE_API_URL`).
  5. Create `docker-compose.yml` with services for `postgres`, `backend`, and `frontend`, plus a `GET /api/health` endpoint verifying DB connectivity.
- **Definition of Done:** `docker compose up --build` starts PostgreSQL, Express, and Vite cleanly, and `/api/health` returns `200 OK`.

---

## Sprint 1: Database Schema, Prisma Migrations & Seed Data
**Goal:** Implement the relational data model with Prisma ORM, constraints, indexes, and repeatable seed data.

- **Tasks:**
  1. Initialize Prisma (`prisma/schema.prisma`) configured for PostgreSQL and run `npx prisma migrate dev`.
  2. Define Prisma models with relations (`@relation`), foreign keys, and indexes (`@@index`):
     - `User` (`id`, `name`, `email` unique, `passwordHash`, `role`, `createdAt`)
     - `Order` (`id`, `customerId`, `status`, `deliveryDate`, `totalAmount`, `itemName`, `category`, `createdAt`)
     - `Ticket` (`id`, `customerId`, `orderId` optional, `subject`, `description`, `category`, `status`, `priority`, `createdAt`, `updatedAt`)
     - `Message` (`id`, `ticketId`, `senderType`, `content`, `createdAt`)
     - `Refund` (`id`, `orderId`, `ticketId`, `amount`, `reason`, `status`, `idempotencyKey` unique, `requestedBy`, `reviewedBy`, `createdAt`, `updatedAt`)
     - `Escalation` (`id`, `ticketId`, `summary`, `priority`, `assignedTo`, `decision`, `internalNote`, `createdAt`, `updatedAt`)
     - `AuditLog` (`id`, `actorId`, `action`, `entityType`, `entityId`, `metadata`, `createdAt`)
  3. Create `prisma/seed.ts` (configured in `package.json` `"prisma": { "seed": ... }`) with:
     - 2+ customers and 1+ support agent/admin
     - Orders covering: eligible refund (≤ ₹5,000, within window), high-value order (> ₹5,000), expired return window, and non-delivered/cancelled orders.
- **Definition of Done:** `npx prisma migrate deploy && npx prisma db seed` runs idempotently and populates PostgreSQL with realistic test data.

---

## Sprint 2: Authentication, RBAC & Core REST APIs
**Goal:** Secure user authentication, server-side role/ownership authorization, and core CRUD APIs with OpenAPI docs.

- **Tasks:**
  1. Implement password hashing (`bcrypt` or `argon2`) and JWT session handling.
  2. Build auth endpoints: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`.
  3. Implement middleware: `authenticate` (401 on missing/invalid token) and `authorize(roles)` (403 on unauthorized role).
  4. Implement Order endpoints (`GET /api/orders`, `GET /api/orders/:id`) with strict customer ownership checks.
  5. Implement Ticket & Message endpoints (`POST /api/tickets`, `GET /api/tickets`, `GET /api/tickets/:id`, `PATCH /api/tickets/:id`, `GET /api/tickets/:id/messages`).
  6. Add Zod request validation, global error handler, and Swagger/OpenAPI UI at `/api-docs`.
- **Definition of Done:** All core endpoints are documented in Swagger, validate payloads, and block cross-customer data access.

---

## Sprint 3: Refund Engine, Escalations & Mandatory Guardrails
**Goal:** Build the deterministic server-side refund & escalation business logic decoupled from the LLM.

- **Tasks:**
  1. Implement `RefundService` with server-side checks:
     - Order ownership & existence (safe 404/403 without leaking other customers' data)
     - Delivery status & category return window eligibility
     - Refundable amount validation (`amount > 0` and `amount <= remaining_refundable`)
     - **₹5,000 threshold:** If `amount > 5000`, block auto-refund and create an escalation instead
     - **Idempotency:** Enforce `idempotency_key` so retries never create duplicate refund records
  2. Implement simulated payment/refund execution (no real payment rails).
  3. Implement Staff/Admin endpoints:
     - `GET /api/escalations`, `POST /api/escalations/:id/review` (approve, reject, request more info)
     - `POST /api/tickets/:id/notes` (internal staff notes)
     - `POST /api/refunds/:id/decision` (staff approve/reject)
  4. Record `audit_logs` for every refund request, approval, rejection, and escalation.
- **Definition of Done:** Refund eligibility, ₹5,000 escalation, idempotency, and audit logging are enforced entirely in Express services.

---

## Sprint 4: Local RAG Policy Store & Gemini AI Support Agent
**Goal:** Integrate the Gemini-powered customer support agent with tool calling, local policy retrieval, and security guardrails.

- **Tasks:**
  1. Create an inspectable local policy document (`policies/return_policy.md` or `.json`) defining return windows and rules per category.
  2. Implement `search_return_policy(category)` using local keyword/BM25 or vector retrieval.
  3. Implement the 4 agent tools backed by Express services:
     - `get_order_details(order_id)` (scoped to authenticated customer)
     - `search_return_policy(category)`
     - `process_refund(order_id, amount, reason)` (delegates to `RefundService`)
     - `escalate_to_human(ticket_id, summary, priority)`
  4. Integrate Gemini API (`@google/genai`) in `POST /api/tickets/:id/messages`:
     - Load persisted conversation history for multi-turn context
     - System prompt hardening against prompt injection & policy overrides
     - Clarify missing `order_id` before calling order/refund tools
     - Graceful fallback & error handling if Gemini or DB/tool fails (never report false success)
     - Add `MOCK_LLM=true` provider mode for deterministic automated testing without API quota.
- **Definition of Done:** Customers can chat multi-turn with the Gemini agent, trigger policy lookups, create valid refunds (≤ ₹5,000), or trigger escalations (> ₹5,000).

---

## Sprint 5: Frontend — Auth, Customer Dashboard & Order/Ticket Views
**Goal:** Build the customer-facing React + Vite + Tailwind UI (excluding chat).

- **Tasks:**
  1. Set up React Router, Auth Context, and typed API client.
  2. Build **Register**, **Login**, and **Logout** screens with form validation and error banners.
  3. Build **Customer Dashboard** showing recent orders, open tickets, and ticket/refund statuses.
  4. Build **Order Details & Refund Progress** view.
  5. Build **Support Ticket Creation Form** (`category`, `subject`, `description`, optional `order_id` dropdown).
  6. Ensure responsive desktop/mobile layout plus loading, empty, validation, and error states.
- **Definition of Done:** A customer can register, log in, inspect orders, and create a support ticket on both desktop and mobile viewports.

---

## Sprint 6: Frontend — AI Chat Interface & Internal Support Dashboard
**Goal:** Complete the customer chat UI and the internal staff operational dashboard.

- **Tasks:**
  1. Build **Customer Chat Interface** inside Ticket Detail:
     - Message bubbles for customer, AI agent, and support staff
     - Timestamps and action/status badges (e.g., `Refund Approved`, `Escalated to Human`, `Policy Rejected`)
     - Persisted history on reload + error handling if message send fails
  2. Build **Internal Support Dashboard** (protected for `support_agent` / `admin`):
     - Ticket list with search, status filter, and priority filter
     - Ticket Detail view with customer info, linked order context, and full chat transcript
  3. Build **Escalation Review View**:
     - Approve / Reject / Request More Info actions
     - Internal notes form & ticket status updater
- **Definition of Done:** End-to-end customer chat and staff escalation review workflows work seamlessly in the browser.

---

## Sprint 7: Automated Testing & Security Verification
**Goal:** Implement automated tests for all 9 mandatory scenarios and verify security expectations.

- **Tasks:**
  1. Set up test runner (e.g., Vitest + Supertest) against a test PostgreSQL database (with `MOCK_LLM=true`).
  2. Write integration/E2E tests for all **9 required scenarios**:
     - Customer authentication & cross-customer access control (`401`/`403`)
     - Ticket creation & persisted conversation retrieval
     - Missing `order_id` -> agent asks for clarification, no refund executed
     - Eligible refund -> policy & order checks pass, exactly 1 refund record created
     - Expired return window -> rejected with clear reason
     - Refund > ₹5,000 -> escalation created, refund not auto-executed
     - Duplicate refund submission -> idempotency prevents duplicate transactions
     - Prompt injection attempt -> policies, ₹5,000 limit, and auth remain enforced
     - API / DB failure -> backend does not report false success; UI shows useful error
  3. Verify security checklist: XSS-safe React rendering, parameterized DB queries, no secrets in git, redacted structured logs.
- **Definition of Done:** All automated tests pass with a single command (`npm test`), covering all 9 scenarios.

---

## Sprint 8: Documentation, Diagrams & Final Demo Prep
**Goal:** Finalize all submission deliverables for evaluation.

- **Tasks:**
  1. Write comprehensive `README.md` (prerequisites, `.env` setup, Docker Compose commands, DB migrations/seed commands, test commands, Gemini API & local RAG explanation).
  2. Create **Architecture Diagram** (Frontend -> Express API -> PostgreSQL / Gemini Agent / Tools / Human Review).
  3. Create **ER / Database Schema Diagram**.
  4. Export OpenAPI JSON / API collection.
  5. Record a **5–10 minute demo video** walking through the Customer Journey and Internal Support Dashboard.
- **Definition of Done:** Every item in the [REQUIREMENTS.md](file:///D:/Projects/DevSecOps_Assignment2/REQUIREMENTS.md) deliverables checklist is complete and verified in a clean Docker run.
