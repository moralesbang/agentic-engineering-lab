# TaskFlow authentication data model

[Prisma schema](../../taskflow/prisma/schema.prisma) implementing [ADR 0002](../adr/0002-authentication.md).

```mermaid
erDiagram
    USER ||--o{ SESSION : authenticates
    USER ||--o{ PROJECT_MEMBERSHIP : owns
    PROJECT ||--o| PROJECT_MEMBERSHIP : assigned
    PROJECT ||--o{ ISSUE : contains

    USER {
        string id PK
        string emailKey UK "nullable until registration"
        string passwordHash "nullable until registration"
        datetime registeredAt "nullable until registration"
        datetime createdAt
    }

    SESSION {
        string id PK
        string userId FK
        bytes credentialDigest UK
        string contextId UK
        string endReason "nullable"
        datetime createdAt
        datetime lastActivityAt
        datetime absoluteExpiresAt "nullable for anonymous sessions"
        datetime revokedAt "nullable"
    }

    PROJECT {
        string id PK
        string name
        string description "nullable"
        datetime createdAt
    }

    PROJECT_MEMBERSHIP {
        string projectId PK,FK
        string userId FK
        string nameKey "unique per owner"
    }

    ATTEMPT {
        string id PK
        string budget
        bytes scopeDigest
        datetime occurredAt
    }

    ISSUE {
        string id PK
        string projectId FK
        string title
        string description "nullable"
        string assignee "display label only"
        string status
        int revision
        datetime createdAt
    }
```

## Ownership and integrity

- A user owns one implicit workspace. Registration sets the normalized login
  email, salted adaptive password hash and registration time together. The
  user ID and all project and issue records stay unchanged.
- Each session belongs to one user. Multiple sessions allow independent browser
  sign-ins and revocation. The session ID is an internal record identifier.
  Only a valid cookie credential can authenticate a request.
- Each new project has exactly one owner. Enforce uniqueness on
  `(userId, nameKey)` using the [existing normalization rule](../DOMAIN.md).
  Issues inherit access from their project.
- Existing unassigned projects remain inaccessible. Only the local operator
  may assign the entire set to one registered user in a single transaction.
  Compute keys for all names, including legacy rows with null keys. Conflicts
  within the set or with the recipient's projects block the entire assignment.
