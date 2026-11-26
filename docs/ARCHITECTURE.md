# System Architecture

## High-Level Flow

```mermaid
flowchart TD
    Customer["Customer Browser (React + Vite + Tailwind)"]
    Staff["Support Staff Browser (React + Vite + Tailwind)"]
    API["Express.js REST API + Zod + JWT/RBAC"]
    Agent["AI Support Agent Service (Gemini API / MOCK_LLM)"]
    Tools["Scoped Agent Tools"]
    RAG["Local Policy RAG (policies/return_policy.md)"]
    RefundSvc["RefundService (Window, Ownership, Idempotency, >₹5,000)"]
    EscSvc["EscalationService & AuditLog"]
    DB[("PostgreSQL + Prisma ORM")]

    Customer -->|"HTTPS + JWT"| API
    Staff -->|"HTTPS + JWT"| API
    API -->|"Chat Turn"| Agent
    Agent -->|"Tool Calls"| Tools
    Tools -->|"search_return_policy"| RAG
    Tools -->|"get_order_details"| DB
    Tools -->|"process_refund"| RefundSvc
    Tools -->|"escalate_to_human"| EscSvc
    RefundSvc -->|"<= ₹5,000 Processed / > ₹5,000 Escalated"| DB
    EscSvc -->|"Escalations & Audit Trail"| DB
    API -->|"Staff Review / Approve / Reject"| EscSvc
```

## Key Architectural Boundaries

1. **LLM Decoupled from Execution:** The Gemini agent never writes directly to `refunds` or bypasses checks. Every refund call goes through `RefundService`, which is the single source of truth for ownership, return windows, idempotency, and the ₹5,000 escalation limit.
2. **Role-Based Access Control:** Express middleware (`authenticate`, `authorize`) enforces customer record isolation and staff-only operational endpoints on the server.
