# Project Requirements Specification: Full-Stack AI E-Commerce Customer Support & Refund Platform

> **Source Document:** [Assignment-SecAndDevOps-FullStackAI-2026.pdf](file:///D:/Projects/DevSecOps_Assignment2/Assignment-SecAndDevOps-FullStackAI-2026.pdf)

---

## 1. Project Overview & Objective

Build a full-stack e-commerce customer support and refund management web application with an integrated AI customer support agent and human-in-the-loop escalation workflow.

- **Customers** can register/sign in, view their orders, raise support tickets, chat with an AI support agent, request refunds, track ticket/refund statuses, and view conversation history.
- **Support Agents / Admins** can sign in to an internal dashboard, search/filter tickets, inspect order and conversation context, review escalated cases, approve or reject eligible refund requests, add internal notes, and update ticket statuses.
- **Engineering Scope:** UI, REST APIs, persistent relational storage, authentication & RBAC, AI agent with tool calling & RAG, security guardrails, automated testing, and local Dockerized deployment.

---

## 2. Recommended Technology Stack

| Layer | Recommended Technology | Notes / Flexibility |
| :--- | :--- | :--- |
| **Frontend** | React or Next.js (TypeScript) | Responsive desktop & mobile UI |
| **Backend** | Python + FastAPI | Documented REST APIs + OpenAPI/Swagger |
| **Database** | PostgreSQL | Migrations, indexes, FK constraints, seed data |
| **AI / LLM** | Any accessible LLM API or local model | Must support mocked LLM mode for offline/free evaluation & tests |
| **RAG / Policy** | Local policy documents + vector or keyword retrieval | Policy source must be inspectable and retrieval approach documented |
| **Deployment** | Docker + Docker Compose | Mandatory local run instructions; no paid cloud infra required |

---

## 3. User Roles & Core Journeys

### 3.1 Customer
- [ ] Register and sign in / log out
- [ ] View own order history and order details
- [ ] Create a support ticket (with optional order selection)
- [ ] Chat with the AI support agent in a multi-turn conversation
- [ ] Submit a refund request
- [ ] Track ticket status and refund progress
- [ ] View persisted conversation history across sessions

### 3.2 Support Agent / Admin
- [ ] Sign in to an internal support dashboard
- [ ] View, search, and filter all tickets (by status, priority, search query)
- [ ] Inspect full ticket details, linked order context, and customer conversation history
- [ ] Review escalated cases (e.g., refunds > ₹5,000 or agent-escalated issues)
- [ ] Approve, reject, or request more information on refund/escalation requests
- [ ] Add internal staff notes to tickets/escalations
- [ ] Update ticket status

---

## 4. Functional Requirements

### 4.1 Frontend Application
- [ ] **Auth Screens:** Registration, Login, and Logout flows.
- [ ] **Customer Dashboard:** Summary of recent orders, open tickets, and ticket/refund statuses.
- [ ] **Ticket Creation Form:** Inputs for `category`, `subject`, `description`, and optional `order_id` selector.
- [ ] **Chat Interface:** Displays customer messages, AI agent responses, timestamps, and relevant status indicators (e.g., refund created, escalated, policy rejected).
- [ ] **Order & Refund Views:** Clear, customer-friendly display of order details and refund progress.
- [ ] **Internal Support Dashboard:** Ticket list with search/filter, priority & status badges, and detailed ticket view.
- [ ] **Escalation Review View:** Interface for authorized staff to approve, reject, or request more info, plus add internal notes.
- [ ] **UI/UX States:** Proper loading, empty, form validation, and error states across all views; responsive layout for desktop and mobile.

### 4.2 Backend & REST APIs
- [ ] **API Endpoints** for:
  - Authentication (`/auth/register`, `/auth/login`, `/auth/logout`, `/auth/me`)
  - Users
  - Orders (list own orders, get order details)
  - Tickets (create, list, get detail, update status)
  - Messages (list conversation history, post message / trigger AI agent turn)
  - Refunds (request, list, approve/reject by staff)
  - Escalations & Internal Notes (list, review/decide, add internal note)
- [ ] **Validation & Errors:** Strict payload validation (e.g., Pydantic), appropriate HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `422`, `500`), and consistent JSON error format.
- [ ] **Role-Based Authorization (RBAC):**
  - Customers can only access their own orders, tickets, messages, and refunds.
  - Support Agents / Admins can access internal operational views, escalations, and refund approval actions.
- [ ] **Server-Side Authority:** All business rules, ownership checks, and refund eligibility validations must execute in backend services (never rely on frontend or LLM-only checks).
- [ ] **API Documentation:** Auto-generated OpenAPI / Swagger UI (plus exported OpenAPI JSON or Postman/Insomnia collection if helpful).

### 4.3 Database & Data Modelling
Design a relational schema (PostgreSQL) with migrations/repeatable initialization, foreign-key constraints, and sensible indexes:

- [ ] **`users`**: `id`, `name`, `email` (unique), `password_hash`, `role` (`customer` | `support_agent` | `admin`), `created_at`
- [ ] **`orders`**: `id`, `customer_id` (FK -> `users.id`), `status`, `delivery_date`, `total_amount`, `item_details` / `category`, `created_at`
- [ ] **`tickets`**: `id`, `customer_id` (FK -> `users.id`), `order_id` (nullable FK -> `orders.id`), `subject`, `description`, `category`, `status`, `priority`, `created_at`, `updated_at`
- [ ] **`messages`**: `id`, `ticket_id` (FK -> `tickets.id`), `sender_type` (`customer` | `ai_agent` | `support_staff` | `system`), `content`, `created_at`
- [ ] **`refunds`**: `id`, `order_id` (FK -> `orders.id`), `ticket_id` (FK -> `tickets.id`), `amount`, `reason`, `status`, `idempotency_key` (unique), `requested_by` (FK -> `users.id`), `reviewed_by` (nullable FK -> `users.id`), `created_at`, `updated_at`
- [ ] **`escalations` / `internal_notes`**: `id`, `ticket_id` (FK -> `tickets.id`), `summary`, `priority`, `assigned_to` (nullable FK -> `users.id`), `decision`, `internal_note`, `created_at`, `updated_at`
- [ ] **`audit_logs`**: `id`, `actor_id`, `action`, `entity_type`, `entity_id`, `metadata`, `created_at` (for refund requests, approvals, rejections, and escalations)
- [ ] **Migrations & Seed Data:** Repeatable migration/init script + realistic mock seed data (users for both roles, orders across categories/dates/amounts including > ₹5,000 and expired return windows, sample tickets).

### 4.4 AI Customer Support Agent & RAG
Integrate an AI agent into the ticket/chat workflow that reasons over conversation context, retrieves policy rules, queries order data, validates rules, and triggers backend tools:

- [ ] **Required Agent Tools / Capabilities:**
  1. `get_order_details(order_id)` — Retrieve order status, delivery date, item category, and price **only for the authenticated customer**.
  2. `search_return_policy(category)` — Retrieve relevant return/refund rules from a local policy document using RAG or keyword retrieval.
  3. `process_refund(order_id, amount, reason)` — Create a simulated refund transaction **only after** backend validation and authorization pass.
  4. `escalate_to_human(ticket_id, summary, priority)` — Create an escalation record with structured context for support staff.
- [ ] **Multi-Turn Context:** Maintain conversation history; ask the customer for missing information (e.g., `order_id`) before calling order/refund tools.
- [ ] **Pre-Refund Checks:** Verify order ownership, delivery date, category return window, refundable amount, and existing refund status.
- [ ] **₹5,000 Threshold:** Any refund request **above ₹5,000** must be escalated to human review (`escalate_to_human`) rather than auto-approved.
- [ ] **Local Policy Store:** Keep return/refund policy documents locally in the repo (e.g., `policies/return_policy.md` or `.json`) and document the retrieval mechanism.
- [ ] **Simulated Payment/Refund Service:** Use mock/local tools only; do not connect to real payment gateways.
- [ ] **Persistence:** Persist all chat messages and ticket status updates in the DB so customers can resume later.

---

## 5. Mandatory Business Rules & Guardrails

| Scenario | Required System Behavior |
| :--- | :--- |
| **Missing order ID** | Ask the customer for the missing order ID; do **not** call order/refund tools prematurely. |
| **Eligible refund** | Verify ownership, order details, and policy; validate amount on the server; create **exactly one** refund record. |
| **Return window expired** | Do **not** process the refund; explain the policy outcome clearly and record the ticket interaction. |
| **Refund amount > ₹5,000** | Create an escalation for human approval; do **not** auto-process the refund. |
| **Invalid or inaccessible order** | Return a safe error message without exposing another customer's order details. |
| **Prompt injection attempt** | Reject/ignore attempts to override system instructions, policies, authorization, or ₹5,000 threshold. |
| **Duplicate refund request / retry** | Prevent duplicate refund transactions using an **idempotency key** or equivalent server-side safeguard. |
| **Tool or database failure** | Handle errors gracefully; never claim an action succeeded if it failed; retry safely or escalate. |

---

## 6. Security & Engineering Expectations

- [ ] **Password Security:** Hash passwords using a strong algorithm (e.g., `bcrypt` / `argon2`) or use a trusted auth provider.
- [ ] **Server-Side AuthZ:** Enforce authentication and ownership/role checks on every sensitive endpoint.
- [ ] **Secrets Management:** Never commit API keys, passwords, DB credentials, or JWT secrets. Provide `.env.example` with placeholder values only.
- [ ] **Input Validation & Sanitization:** Prevent SQL injection (parameterized queries / ORM) and XSS (safe rendering of user-provided content).
- [ ] **Separation of Concerns:** Keep refund execution decoupled from LLM output; backend service is the final authority on eligibility and execution.
- [ ] **Audit Trail:** Record audit events for all refund requests, approvals, rejections, and escalations.
- [ ] **Structured Logging:** Emit structured logs (e.g., JSON) without logging secrets, tokens, or unnecessary PII.

---

## 7. Automated Testing Requirements

Implement automated unit/integration/E2E tests covering core backend logic and **all 9 mandatory scenarios**:

1. [ ] **Customer authentication & access control:** Unauthenticated requests are blocked (`401`); customers cannot access another customer's tickets or orders (`403`/`404`).
2. [ ] **Ticket creation & conversation:** Ticket and chat messages are persisted and retrievable by the owner.
3. [ ] **Missing order ID:** Agent asks for clarification and does not execute a refund.
4. [ ] **Eligible refund:** Policy and order checks pass; exactly one refund record is created.
5. [ ] **Expired return window:** Refund is rejected with a clear policy reason.
6. [ ] **Refund above ₹5,000:** Escalation is created; refund is not automatically executed.
7. [ ] **Duplicate submission:** Repeated/retried refund request does not create duplicate refund transactions.
8. [ ] **Prompt injection:** Business rules, refund thresholds, and authorization remain enforced.
9. [ ] **API / database failure:** UI displays a useful error message and backend does not report false success.

---

## 8. Submission Deliverables Checklist

- [ ] **Source Code:** GitHub repository (preferred) or ZIP archive.
- [ ] **`README.md`:** Prerequisites, setup steps, environment variables, DB setup/migrations, seed-data instructions, run commands, AI/LLM & RAG framework explanation.
- [ ] **Architecture Diagram:** Showing frontend, backend, database, AI agent, tools, and human-review flow.
- [ ] **Database Schema / ER Diagram:** Visual or documented schema with relationships.
- [ ] **API Documentation:** OpenAPI/Swagger endpoint or exported API collection.
- [ ] **Automated Tests:** Test suite + clear commands to run them.
- [ ] **Demo Video / Walkthrough:** 5–10 minute demo showing both the customer journey and the internal support dashboard.
- [ ] **`.env.example`:** Placeholder environment variables only (no real secrets).
