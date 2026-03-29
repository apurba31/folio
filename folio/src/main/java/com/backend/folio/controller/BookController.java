package com.backend.folio.controller;

import com.backend.folio.dto.BookCreateRequest;
import com.backend.folio.dto.BookDetailDto;
import com.backend.folio.dto.BookSummaryDto;
import com.backend.folio.dto.BookUpdateRequest;
import com.backend.folio.dto.CoverUploadResponse;
import com.backend.folio.dto.PageDto;
import com.backend.folio.service.BookService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.headers.Header;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

/**
 * Catalog endpoints for discovering and managing books.
 */
@RestController
@RequestMapping("/api/books")
@RequiredArgsConstructor
@Tag(
        name = "Books",
        description = "Book catalog, search, covers, and author directory (author endpoints share this tag)")
public class BookController {

    private final BookService bookService;

    /**
     * Search or list books with optional full-text query, genre slug, or author filter.
     */
    @GetMapping
    @Operation(
            summary = "Search or list books",
            description = "Supports full-text search (q), genre filter, author filter. Public endpoint."
    )
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Paginated list of books"),
        @ApiResponse(responseCode = "400", description = "Invalid query or paging parameters")
    })
    public ResponseEntity<PageDto<BookSummaryDto>> searchBooks(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String genre,
            @RequestParam(required = false) UUID authorId,
            @PageableDefault(size = 12, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return ResponseEntity.ok(bookService.searchBooks(q, genre, authorId, pageable));
    }

    /**
     * Returns full book detail including aggregates and cover URL when configured.
     */
    @GetMapping("/{id}")
    @Operation(
            summary = "Get book details by ID",
            description = "Includes cover image URL, ratings, availability. Public."
    )
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Book detail"),
        @ApiResponse(responseCode = "404", description = "Book not found")
    })
    public ResponseEntity<BookDetailDto> getBookById(@PathVariable UUID id) {
        return ResponseEntity.ok(bookService.getBookById(id));
    }

    /**
     * Creates a new catalog book (librarian or admin).
     */
    @PostMapping
    @PreAuthorize("hasAnyRole('LIBRARIAN', 'ADMIN')")
    @Operation(
            summary = "Create a new book",
            description = "LIBRARIAN or ADMIN role required."
    )
    @ApiResponses({
        @ApiResponse(
                responseCode = "201",
                description = "Book created",
                headers = @Header(name = "Location", description = "URL of created book")
        ),
        @ApiResponse(responseCode = "400", description = "Validation error"),
        @ApiResponse(responseCode = "403", description = "Insufficient role"),
        @ApiResponse(responseCode = "409", description = "ISBN already exists")
    })
    public ResponseEntity<BookDetailDto> createBook(@Valid @RequestBody BookCreateRequest request) {
        final BookDetailDto created = bookService.createBook(request);
        final URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}")
                .buildAndExpand(created.id())
                .toUri();
        return ResponseEntity.created(location).body(created);
    }

    /**
     * Updates book metadata and relationships (partial update).
     */
    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('LIBRARIAN', 'ADMIN')")
    @Operation(summary = "Update book metadata")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Updated book"),
        @ApiResponse(responseCode = "404", description = "Book not found")
    })
    public ResponseEntity<BookDetailDto> updateBook(
            @PathVariable UUID id,
            @Valid @RequestBody BookUpdateRequest request
    ) {
        return ResponseEntity.ok(bookService.updateBook(id, request));
    }

    /**
     * Deletes a book when safe (admin only).
     */
    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Delete a book. Fails if active loans exist.")
    @ApiResponses({
        @ApiResponse(responseCode = "204", description = "Deleted"),
        @ApiResponse(responseCode = "409", description = "Active loans exist")
    })
    public ResponseEntity<Void> deleteBook(@PathVariable UUID id) {
        bookService.deleteBook(id);
        return ResponseEntity.noContent().build();
    }

    /**
     * Uploads or replaces the cover image for a book.
     */
    @PostMapping(value = "/{id}/cover", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('LIBRARIAN', 'ADMIN')")
    @Operation(
            summary = "Upload or replace book cover image",
            description = "Accepts JPEG, PNG, or WebP. Max 5MB. Returns presigned URL valid for 30 minutes."
    )
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Cover uploaded, presigned URL returned"),
        @ApiResponse(responseCode = "400", description = "Invalid file type or size"),
        @ApiResponse(responseCode = "403", description = "Insufficient role"),
        @ApiResponse(responseCode = "404", description = "Book not found")
    })
    public ResponseEntity<CoverUploadResponse> uploadCover(
            @PathVariable UUID id,
            @RequestParam("file") MultipartFile file
    ) {
        return ResponseEntity.ok(bookService.uploadCover(id, file));
    }
}
