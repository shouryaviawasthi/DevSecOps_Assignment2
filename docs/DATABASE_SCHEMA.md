# Database Schema & ER Diagram

```mermaid
erDiagram
    User ||--o{ Order : places
    User ||--o{ Ticket : raises
    User ||--o{ Refund : requests
    User ||--o{ Refund : reviews
    User ||--o{ Escalation : assigned_to
    User ||--o{ AuditLog : performs
    Order ||--o{ Ticket : linked_to
    Order ||--o{ Refund : has
    Ticket ||--o{ Message : contains
    Ticket ||--o{ Refund : triggers
    Ticket ||--o{ Escalation : escalates_to

    User {
        uuid id PK
        string name
        string email UK
        string password_hash
        enum role
        datetime created_at
    }

    Order {
        string id PK
        uuid customer_id FK
        enum status
        datetime delivery_date
        decimal total_amount
        string item_name
        string category
        datetime created_at
    }

    Ticket {
        uuid id PK
        uuid customer_id FK
        string order_id FK
        string subject
        string description
        string category
        enum status
        enum priority
        datetime created_at
        datetime updated_at
    }

    Message {
        uuid id PK
        uuid ticket_id FK
        enum sender_type
        string content
        datetime created_at
    }

    Refund {
        uuid id PK
        string order_id FK
        uuid ticket_id FK
        decimal amount
        string reason
        enum status
        string idempotency_key UK
        uuid requested_by FK
        uuid reviewed_by FK
        datetime created_at
        datetime updated_at
    }

    Escalation {
        uuid id PK
        uuid ticket_id FK
        string summary
        enum priority
        uuid assigned_to FK
        enum decision
        string internal_note
        datetime created_at
        datetime updated_at
    }

    AuditLog {
        uuid id PK
        uuid actor_id FK
        string action
        string entity_type
        string entity_id
        json metadata
        datetime created_at
    }
```
