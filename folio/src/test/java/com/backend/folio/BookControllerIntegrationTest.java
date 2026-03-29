package com.backend.folio;

import com.backend.folio.security.WithMockGoogleUser;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.jdbc.Sql;
import org.springframework.test.web.servlet.MockMvc;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.utility.DockerImageName;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.greaterThanOrEqualTo;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.notNullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Integration tests for the Book API endpoints.
 *
 * <p>Uses Testcontainers to spin up real PostgreSQL and Redis instances,
 * ensuring tests run against the same infrastructure as production.</p>
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@AutoConfigureMockMvc
@Testcontainers
@Sql(scripts = "classpath:test-data.sql", executionPhase = Sql.ExecutionPhase.BEFORE_TEST_METHOD)
@Sql(scripts = "classpath:cleanup.sql", executionPhase = Sql.ExecutionPhase.AFTER_TEST_METHOD)
class BookControllerIntegrationTest {

    @Container
    static final PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:15-alpine")
            .withDatabaseName("folio_test")
            .withUsername("test")
            .withPassword("test");

    @Container
    @SuppressWarnings("resource")
    static final GenericContainer<?> redis = new GenericContainer<>(DockerImageName.parse("redis:7-alpine"))
            .withExposedPorts(6379);

    @DynamicPropertySource
    static void configureProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", postgres::getJdbcUrl);
        registry.add("spring.datasource.username", postgres::getUsername);
        registry.add("spring.datasource.password", postgres::getPassword);
        registry.add("spring.data.redis.host", redis::getHost);
        registry.add("spring.data.redis.port", () -> redis.getMappedPort(6379));
        registry.add("spring.jpa.hibernate.ddl-auto", () -> "create-drop");
        registry.add("spring.flyway.enabled", () -> "false");
        registry.add("folio.google.client-id", () -> "test-client-id.apps.googleusercontent.com");
        registry.add("folio.minio.endpoint", () -> "http://localhost:9000");
        registry.add("folio.minio.access-key", () -> "test");
        registry.add("folio.minio.secret-key", () -> "test12345");
        registry.add("folio.minio.bucket-name", () -> "folio-covers");
        registry.add("folio.minio.presigned-url-ttl-minutes", () -> "30");
        registry.add("folio.loan.duration-days", () -> "14");
        registry.add("folio.loan.fine-cents-per-day", () -> "25");
        registry.add("folio.hold.max-concurrent-per-user", () -> "3");
        registry.add("folio.hold.expiry-days", () -> "3");
        registry.add("folio.cors.allowed-origins", () -> "http://localhost:5173");
    }

    @Autowired
    private MockMvc mockMvc;

    // =========================================================================
    // GET /api/books/{id}
    // =========================================================================
    @Nested
    @DisplayName("GET /api/books/{id}")
    class GetBook {

        @Test
        @DisplayName("returns 200 with book detail when book exists")
        void getBook_whenExists_returns200WithBookDetail() throws Exception {
            mockMvc.perform(get("/api/books/d0000000-0000-0000-0000-000000000001")
                            .accept(MediaType.APPLICATION_JSON))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.id", is("d0000000-0000-0000-0000-000000000001")))
                    .andExpect(jsonPath("$.title", is("1984")))
                    .andExpect(jsonPath("$.authors", hasSize(1)))
                    .andExpect(jsonPath("$.authors[0].lastName", is("Orwell")))
                    .andExpect(jsonPath("$.genres", hasSize(2)));
        }

        @Test
        @DisplayName("returns 404 with ProblemDetail when book does not exist")
        void getBook_whenNotFound_returns404WithProblemDetail() throws Exception {
            mockMvc.perform(get("/api/books/00000000-0000-0000-0000-000000000099")
                            .accept(MediaType.APPLICATION_JSON))
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.title", is("Not Found")))
                    .andExpect(jsonPath("$.detail", notNullValue()));
        }
    }

    // =========================================================================
    // GET /api/books (search)
    // =========================================================================
    @Nested
    @DisplayName("GET /api/books (search)")
    class SearchBooks {

        @Test
        @DisplayName("returns filtered results when query matches title")
        void searchBooks_withQuery_returnsFilteredResults() throws Exception {
            mockMvc.perform(get("/api/books")
                            .param("q", "1984")
                            .accept(MediaType.APPLICATION_JSON))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.content", hasSize(1)))
                    .andExpect(jsonPath("$.content[0].title", is("1984")));
        }

        @Test
        @DisplayName("returns filtered results when genre slug is provided")
        void searchBooks_withGenre_returnsFilteredResults() throws Exception {
            mockMvc.perform(get("/api/books")
                            .param("genre", "dystopian")
                            .accept(MediaType.APPLICATION_JSON))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.content", hasSize(2)));
        }
    }

    // =========================================================================
    // POST /api/books
    // =========================================================================
    @Nested
    @DisplayName("POST /api/books")
    class CreateBook {

        private static final String VALID_BOOK_JSON = """
                {
                  "title": "Animal Farm",
                  "isbn": "9780451526342",
                  "description": "A satirical allegorical novella.",
                  "publishedYear": 1945,
                  "pageCount": 112,
                  "language": "en",
                  "authorIds": ["b0000000-0000-0000-0000-000000000001"],
                  "genreIds": ["c0000000-0000-0000-0000-000000000001"],
                  "publisherId": "a0000000-0000-0000-0000-000000000001"
                }
                """;

        @Test
        @DisplayName("returns 401 when unauthenticated")
        void createBook_whenUnauthenticated_returns401() throws Exception {
            mockMvc.perform(post("/api/books")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(VALID_BOOK_JSON))
                    .andExpect(status().isUnauthorized());
        }

        @Test
        @WithMockGoogleUser(role = "ROLE_MEMBER")
        @DisplayName("returns 403 when caller has MEMBER role")
        void createBook_whenMemberRole_returns403() throws Exception {
            mockMvc.perform(post("/api/books")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(VALID_BOOK_JSON))
                    .andExpect(status().isForbidden());
        }

        @Test
        @WithMockGoogleUser(googleSub = "test-google-sub-admin", role = "ROLE_ADMIN")
        @DisplayName("returns 201 with Location header when admin creates book")
        void createBook_whenAdminRole_returns201WithLocationHeader() throws Exception {
            mockMvc.perform(post("/api/books")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(VALID_BOOK_JSON))
                    .andExpect(status().isCreated())
                    .andExpect(header().exists("Location"))
                    .andExpect(jsonPath("$.title", is("Animal Farm")))
                    .andExpect(jsonPath("$.id", notNullValue()));
        }

        @Test
        @WithMockGoogleUser(googleSub = "test-google-sub-librarian", role = "ROLE_LIBRARIAN")
        @DisplayName("returns 201 with Location header when librarian creates book")
        void createBook_whenLibrarianRole_returns201WithLocationHeader() throws Exception {
            mockMvc.perform(post("/api/books")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(VALID_BOOK_JSON))
                    .andExpect(status().isCreated())
                    .andExpect(header().exists("Location"))
                    .andExpect(jsonPath("$.title", is("Animal Farm")))
                    .andExpect(jsonPath("$.id", notNullValue()));
        }

        @Test
        @WithMockGoogleUser(googleSub = "test-google-sub-admin", role = "ROLE_ADMIN")
        @DisplayName("returns 400 with field errors when ISBN is invalid")
        void createBook_withInvalidIsbn_returns400WithFieldErrors() throws Exception {
            final String invalidIsbnJson = """
                    {
                      "title": "Bad Book",
                      "isbn": "invalid",
                      "authorIds": ["b0000000-0000-0000-0000-000000000001"],
                      "genreIds": ["c0000000-0000-0000-0000-000000000001"],
                      "publisherId": "a0000000-0000-0000-0000-000000000001"
                    }
                    """;

            mockMvc.perform(post("/api/books")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(invalidIsbnJson))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.title", is("Bad Request")))
                    .andExpect(jsonPath("$.errors", hasSize(greaterThanOrEqualTo(1))));
        }

        @Test
        @WithMockGoogleUser(googleSub = "test-google-sub-admin", role = "ROLE_ADMIN")
        @DisplayName("returns 409 when ISBN already exists")
        void createBook_withDuplicateIsbn_returns409() throws Exception {
            final String duplicateIsbnJson = """
                    {
                      "title": "Duplicate ISBN Book",
                      "isbn": "9780451524935",
                      "authorIds": ["b0000000-0000-0000-0000-000000000001"],
                      "genreIds": ["c0000000-0000-0000-0000-000000000001"],
                      "publisherId": "a0000000-0000-0000-0000-000000000001"
                    }
                    """;

            mockMvc.perform(post("/api/books")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(duplicateIsbnJson))
                    .andExpect(status().isConflict());
        }
    }

    // =========================================================================
    // DELETE /api/books/{id}
    // =========================================================================
    @Nested
    @DisplayName("DELETE /api/books/{id}")
    class DeleteBook {

        @Test
        @WithMockGoogleUser(googleSub = "test-google-sub-admin", role = "ROLE_ADMIN")
        @DisplayName("returns 204 when admin deletes book without active loans")
        void deleteBook_whenAdminRole_returns204() throws Exception {
            mockMvc.perform(delete("/api/books/d0000000-0000-0000-0000-000000000002"))
                    .andExpect(status().isNoContent());
        }

        @Test
        @WithMockGoogleUser(googleSub = "test-google-sub-librarian", role = "ROLE_LIBRARIAN")
        @DisplayName("returns 403 when librarian attempts to delete book")
        void deleteBook_whenLibrarianRole_returns403() throws Exception {
            mockMvc.perform(delete("/api/books/d0000000-0000-0000-0000-000000000002"))
                    .andExpect(status().isForbidden());
        }

        @Test
        @WithMockGoogleUser(googleSub = "test-google-sub-admin", role = "ROLE_ADMIN")
        @DisplayName("returns 409 when book has active loans")
        void deleteBook_whenBookHasActiveLoans_returns409() throws Exception {
            mockMvc.perform(delete("/api/books/d0000000-0000-0000-0000-000000000001"))
                    .andExpect(status().isConflict())
                    .andExpect(jsonPath("$.detail", containsString("active")));
        }
    }
}
