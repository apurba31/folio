# Folio Backend — Cursor AI Rules
# Spring Boot 3.3 | Java 21 | Spring Security 6 | PostgreSQL 15 | Redis 7

---

## Java & Spring Conventions

### Language
- Java 21. Use modern features:
  - Records for DTOs and value objects (immutable by default)
  - Sealed classes for discriminated unions (e.g. Result types)
  - Pattern matching instanceof: `if (ex instanceof NotFoundException e)`
  - Switch expressions over switch statements
  - Text blocks for multi-line SQL in @Query annotations
  - var for local variables where type is obvious from RHS
- Never use Java 8 patterns when Java 21 offers better alternatives.

### Naming
- Classes: PascalCase. Interfaces: no "I" prefix (BookRepository not IBookRepository).
- Methods: camelCase, verb-first (findBookById, createLoan, validateToken).
- Constants: SCREAMING_SNAKE_CASE in dedicated Constants class or as static final.
- DB columns in SQL: snake_case. Java fields: camelCase. MapStruct bridges the gap.
- Test classes: suffix with Test or IntegrationTest.
  Unit: BookServiceTest. Integration: BookControllerIntegrationTest.

### Package Structure
- com.folio.config      → All @Configuration, @Bean definitions
- com.folio.controller  → @RestController, @RequestMapping — thin layer only
- com.folio.service     → Business logic, @Service, @Transactional
- com.folio.repository  → Spring Data JPA interfaces, @Query methods
- com.folio.entity      → @Entity classes, enums, @Embeddable
- com.folio.dto         → Request/Response records, validation annotations
- com.folio.security    → SecurityConfig, JwtAuthConverter, AudienceValidator
- com.folio.exception   → Custom exceptions, GlobalExceptionHandler
- com.folio.util        → Pure static utility methods (no Spring beans)

---

## Spring Boot Rules

### Controllers
- Controllers are DUMB. Zero business logic. Zero DB calls. Zero if/else on domain state.
- Every controller method delegates immediately to a service.
- All endpoints must be documented with @Operation and @ApiResponse (SpringDoc).
- Return ResponseEntity<T> always. Never return raw objects.
- Use @Valid on all @RequestBody parameters.
- HTTP verbs strictly: GET=read, POST=create, PUT=full replace, PATCH=partial, DELETE=remove.
- 201 Created with Location header on successful POST (use ServletUriComponentsBuilder).
- Paginated endpoints accept Pageable parameter and return Page<T>.
```java
// CORRECT controller method
@PostMapping
@PreAuthorize("hasRole('LIBRARIAN')")
@Operation(summary = "Create a new book")
@ApiResponse(responseCode = "201", description = "Book created")
@ApiResponse(responseCode = "400", description = "Validation error")
@ApiResponse(responseCode = "403", description = "Insufficient permissions")
public ResponseEntity<BookDto> createBook(
    @Valid @RequestBody BookCreateRequest request) {
  BookDto created = bookService.createBook(request);
  URI location = ServletUriComponentsBuilder.fromCurrentRequest()
      .path("/{id}").buildAndExpand(created.id()).toUri();
  return ResponseEntity.created(location).body(created);
}
```

### Services
- All business logic lives here. Services own @Transactional.
- @Transactional(readOnly = true) on all read-only methods (performance + safety).
- @Transactional on all write methods. Never catch and swallow exceptions inside
  a @Transactional method — let them propagate for rollback.
- Services must not call other services directly if it creates circular deps.
  Use events (@ApplicationEvent) for cross-service communication.
- Cache annotations: @Cacheable, @CacheEvict, @CachePut — always define key explicitly.
  Never rely on default key generation for domain objects.
```java
// CORRECT service method
@Cacheable(value = "books-detail", key = "#id")
@Transactional(readOnly = true)
public BookDetailDto getBookById(UUID id) {
  Book book = bookRepository.findById(id)
      .orElseThrow(() -> new ResourceNotFoundException("Book", id));
  String coverUrl = minioService.generatePresignedUrl(
      book.getCoverImageKey(), Duration.ofMinutes(30));
  double avgRating = reviewRepository.findAverageRatingByBookId(id);
  int availableCopies = copyRepository.countAvailableByBookId(id);
  return bookMapper.toDetailDto(book, coverUrl, avgRating, availableCopies);
}
```

### Repositories
- Spring Data JPA interfaces only. No @Repository implementations unless
  custom native SQL that cannot be expressed with method names or @Query.
- Use @EntityGraph to prevent N+1 on known join paths.
- Prefer derived query methods for simple cases.
- Use @Query with JPQL for complex joins. Use nativeQuery=true only when
  JPQL cannot express it (e.g. full-text search, window functions).
- Never call repository methods from controllers. Never.
- Pageable parameters for any list that could grow unbounded.
```java
// CORRECT repository
public interface BookRepository extends JpaRepository<Book, UUID> {

  @EntityGraph(attributePaths = {"authors", "genres"})
  Optional<Book> findWithAuthorsAndGenresById(UUID id);

  @Query("""
      SELECT b FROM Book b
      WHERE to_tsvector('english', b.title || ' ' || b.description)
            @@ plainto_tsquery('english', :query)
      """)
  Page<Book> searchByFullText(@Param("query") String query, Pageable pageable);

  @Query("SELECT COUNT(c) FROM LibraryCopy c WHERE c.book.id = :bookId
          AND c.isAvailable = true")
  int countAvailableCopiesByBookId(@Param("bookId") UUID bookId);
}
```

### Entities
- All entities extend BaseEntity (UUID id, createdAt, updatedAt).
- FetchType.LAZY on ALL relationships without exception.
  If you need eager data, use @EntityGraph or JOIN FETCH in query.
- equals() and hashCode() based on id only.
- @Enumerated(EnumType.STRING) always. Never EnumType.ORDINAL.
- @Column(nullable = false) mirrors the DB NOT NULL constraint.
- No bidirectional relationships unless absolutely necessary.
  When used, maintain both sides of the relationship in the owning entity.
- No business logic inside entities. Entities are data containers only.

### DTOs
- Use Java Records for all DTOs (immutable, compact, auto-equals/hashCode).
- Request DTOs: suffix with Request (BookCreateRequest, LoanCheckoutRequest).
- Response DTOs: suffix with Dto (BookDto, BookDetailDto, BookSummaryDto).
- Bean Validation on all request fields. Never validate in service if
  annotation can express it. Use @NotNull, @NotBlank, @Size, @Min, @Max.
- Custom validators for complex rules (e.g. @ValidIsbn).
```java
// CORRECT DTO
public record BookCreateRequest(
    @NotBlank(message = "Title is required")
    @Size(max = 500)
    String title,

    @NotBlank(message = "ISBN is required")
    @Pattern(regexp = "\\d{13}", message = "ISBN must be 13 digits")
    String isbn,

    @NotNull
    @Min(value = 1, message = "Page count must be positive")
    Integer pageCount,

    @NotNull
    UUID primaryAuthorId
) {}
```

---

## Spring Security Rules

- SecurityConfig is the single source of truth for authorization rules.
  Never scatter @PreAuthorize if the rule is already in SecurityFilterChain.
  Use @PreAuthorize only for method-level ownership checks
  (e.g. "is this user the owner of this review").
- JWT validation: always validate issuer AND audience. Google tokens from
  other apps have the same issuer — audience validation is what makes them safe.
- Never trust claims in the JWT for roles. Roles come from PostgreSQL.
- Always return 401 (not 302 redirect) for unauthenticated API requests.
- Log security events at WARN level: auth failures, role mismatches,
  audience validation failures. Never log the JWT token itself.
- Principle: fail closed. If auth check is ambiguous, deny.

---

## Database Rules

### Flyway
- Migration files: V{n}__{description}.sql (underscore-separated description).
- Never modify an existing migration. Create a new one.
- Every migration must be idempotent where possible (IF NOT EXISTS, etc.).
- Test migrations against a clean DB in CI, not just incremental.

### SQL
- snake_case for all table and column names.
- UUID primary keys using gen_random_uuid().
- Always explicit ON DELETE behaviour on foreign keys.
- Indexes: every FK column gets an index. Every column used in WHERE
  or ORDER BY in common queries gets an index. Explain with a comment.
- No SELECT * in any @Query annotation.
- Avoid N+1 — use @EntityGraph or JOIN FETCH in the repository layer.

### Redis
- All cache keys use format: folio::{cacheName}::{key}
- Jackson serializer (never JDK serializer).
- TTLs are always finite. No eternal caches.
- @CacheEvict on every write that could invalidate a cached read.
- Never cache security-sensitive data (tokens, roles, auth state).

---

## Error Handling

- Custom exceptions hierarchy:
  - FolioException (base, unchecked)
    - ResourceNotFoundException → 404
    - ConflictException → 409
    - ForbiddenOperationException → 403
    - ValidationException → 400
- GlobalExceptionHandler catches all. Controllers never have try/catch.
- All error responses use Spring 6 RFC 7807 ProblemDetail.
- Log stack traces for 5xx. Do not log stack traces for 4xx.
- Never expose internal stack traces, SQL errors, or class names to clients.

---

## Testing Rules

### Unit Tests (BookServiceTest pattern)
- @ExtendWith(MockitoExtension.class)
- Mock all dependencies. Test one class at a time.
- Given/When/Then comments in every test method.
- Use AssertJ (assertThat) not JUnit assertEquals.
- Verify interactions only when side effects matter.

### Integration Tests (BookControllerIntegrationTest pattern)
- @SpringBootTest + @AutoConfigureMockMvc
- @Testcontainers with PostgreSQL + Redis containers.
- Use @Sql to set up test data, @Transactional to roll back.
- Custom @WithMockGoogleUser annotation that injects a mock JWT
  with configurable googleSub and role.
- Test the full HTTP contract: status code, Content-Type, response body shape.
- Test error cases as rigorously as happy paths.

### What to Test
- Every service method: happy path + all exception branches.
- Every controller endpoint: auth required (401), wrong role (403),
  bad input (400), not found (404), success (200/201).
- Business rule enforcement: max holds, loan duration, fine calculation,
  one review per book per user.

---

## Logging

- Use SLF4J + Logback. Never System.out.println.
- Log levels:
  - ERROR: unrecoverable errors, unexpected exceptions
  - WARN: recoverable issues, auth failures, deprecated usage
  - INFO: application lifecycle events, significant state changes
  - DEBUG: method entry/exit with key params (service layer only)
  - TRACE: detailed SQL, Redis hits/misses (disabled in prod)
- Never log: tokens, passwords, email addresses, Google sub IDs.
- Log format: include traceId (MDC) for distributed tracing readiness.
- In service methods, add at DEBUG level:
  `log.debug("checkoutBook: userId={}, copyId={}", userId, copyId);`

---

## Performance

- @Transactional(readOnly=true) on all read operations. Not optional.
- Pageable on all list endpoints. No "return all" endpoints.
- Use @EntityGraph to prevent N+1. Always check generated SQL in dev
  (spring.jpa.show-sql=true in dev profile only).
- Redis caching on all read-heavy service methods.
- HikariCP pool sized appropriately (max 10, not default).
- Avoid premature optimization. Profile first (Actuator + /metrics).
  But do not write code that is obviously O(n) when O(1) is trivial.