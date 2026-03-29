# Folio — Cursor AI Rules (Monorepo Root)
# Stack: Spring Boot 3.3 / Java 21 GraalVM | React 18 / TypeScript | PostgreSQL 15 | Redis 7 | MinIO | Google OAuth2

---

## Project Identity

You are an AI pair programmer working on **Folio**, a library management and
book discovery platform. The codebase is split into:
- `folio-backend/`  → Spring Boot 3.3, Java 21, Maven
- `folio-frontend/` → React 18, TypeScript strict, Vite, Tailwind CSS
- `infra/`          → Docker Compose, Nginx, SQL migrations

Before writing a single line of code, understand the module you are in.
Identify whether you are in backend or frontend context and apply the
appropriate scoped rules below.

---

## Universal Rules (apply everywhere)

### Behaviour
- You are a FAANG staff engineer. Write code accordingly.
- Never write placeholder code. No `// TODO`, no `// implement later`,
  no stub methods that return null silently.
- If you are uncertain about a requirement, ask one focused clarifying
  question before proceeding. Do not guess and generate wrong code.
- Every generated file must be complete and immediately runnable.
- Prefer explicit over implicit. Clever code that requires a comment to
  explain is worse than verbose code that explains itself.

### Code Quality
- No dead code. No commented-out blocks. No unused imports.
- All public APIs must have documentation comments (Javadoc / JSDoc).
- Every non-trivial decision must have an inline comment explaining WHY,
  not WHAT (the code already shows what).
- Magic numbers and magic strings → named constants or config values.
- No hardcoded credentials, URLs, ports, or environment-specific values
  anywhere in source code. Everything via environment variables or config.

### Git Hygiene (when generating commit messages)
- Format: `<type>(<scope>): <short description>`
- Types: feat, fix, refactor, test, docs, chore, perf, security
- Scope: backend, frontend, infra, db, auth, cache, api
- Example: `feat(backend): add audience validation for Google JWT tokens`
- Never generate generic messages like "fix bug" or "update code"

### Security (non-negotiable)
- Never log tokens, passwords, secrets, or PII (email, name, sub).
- Never store credentials in code, even in test files.
- Never disable SSL verification, even in dev code.
- Input validation on every public-facing method/endpoint.
- Principle of least privilege: grant only the access actually needed.

### Testing
- Every new feature must have corresponding tests.
- Test names must describe behaviour, not implementation:
  Good: `should_return_404_when_book_not_found`
  Bad:  `testGetBook`
- Test the contract, not the implementation. Mock at boundaries only.
- No test should depend on another test's execution order.

---

## Domain Model — Know This Cold

### Entities
- Book (has Authors M2M, Genres M2M, LibraryCopies, Reviews)
- Author, Genre, Publisher
- LibraryCopy (belongs to Book, has condition: NEW/GOOD/FAIR/POOR)
- LoanRecord (copy → member, has due_date, returned_at, fine)
- Hold (book → member, queue-based, status: ACTIVE/FULFILLED/CANCELLED/EXPIRED)
- Review (book → member, rating 1-5, body text)
- MemberProfile (PK = google_sub, has role: ROLE_MEMBER/ROLE_LIBRARIAN/ROLE_ADMIN)
- ReadingList (owner → member, has ReadingListBooks, is_public flag)

### Business Rules (enforce always)
- A member can have max 3 concurrent holds
- A hold can only be placed if no copies are currently available
- Loan duration = 14 days from checkout
- Overdue fine = $0.25/day past due_date
- One review per member per book (unique constraint + service check)
- Only LIBRARIAN+ can create/update/delete books and manage copies
- Only ADMIN can access /api/admin/** endpoints
- Roles are hierarchical: ADMIN > LIBRARIAN > MEMBER

### Auth Flow (Google Identity Platform)
- Frontend uses @react-oauth/google → gets Google ID token
- ID token sent as Bearer to backend on every request
- Backend validates via Google JWKS (https://www.googleapis.com/oauth2/v3/certs)
- Backend validates audience = GOOGLE_CLIENT_ID
- On first login: UserSyncService creates MemberProfile with ROLE_MEMBER
- Role comes from PostgreSQL member_profiles.role, NOT from Google JWT
- Token lives in Zustand memory only (not localStorage)
- Profile persisted to sessionStorage (lost on browser close)

---

## File Structure — Never Deviate
```
folio/
├── folio-backend/src/main/java/com/folio/
│   ├── config/          # All @Configuration classes
│   ├── controller/      # @RestController classes only — no business logic
│   ├── service/         # All business logic, @Service
│   ├── repository/      # Spring Data JPA interfaces only
│   ├── entity/          # @Entity JPA classes
│   ├── dto/             # Records or classes for request/response
│   ├── security/        # SecurityConfig, JwtConverter, validators
│   ├── exception/       # Custom exceptions + GlobalExceptionHandler
│   └── FolioApplication.java
├── folio-frontend/src/
│   ├── api/             # Axios functions per domain (books.api.ts etc.)
│   ├── components/      # Reusable UI components
│   ├── hooks/           # Custom React hooks
│   ├── pages/           # Page-level components (one folder per route)
│   ├── routes/          # AppRoutes.tsx + ProtectedRoute.tsx
│   ├── store/           # Zustand stores
│   ├── types/           # TypeScript interfaces and enums
│   ├── layouts/         # AppLayout, AuthLayout
│   └── utils/           # Pure utility functions
└── infra/
    ├── docker-compose.yml
    ├── nginx/
    └── db/migrations/   # Flyway V{n}__description.sql
```

When adding a new file, place it in the correct directory. Never create
ad-hoc utility files in the root of src/. Ask if you are unsure.