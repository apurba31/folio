package com.backend.folio.controller;

import com.backend.folio.dto.AuthorDto;
import com.backend.folio.dto.PageDto;
import com.backend.folio.service.AuthorService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Public author directory for catalog cross-links.
 */
@RestController
@RequestMapping("/api/authors")
@RequiredArgsConstructor
@Tag(
        name = "Books",
        description = "Book catalog, search, covers, and author directory (author endpoints share this tag)")
public class AuthorController {

    private final AuthorService authorService;

    /**
     * Paginated authors ordered by last name, then first name.
     */
    @GetMapping
    @Operation(summary = "List authors", description = "Paginated authors sorted by last name. Public.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Paginated author list"),
        @ApiResponse(responseCode = "400", description = "Invalid paging parameters")
    })
    public ResponseEntity<PageDto<AuthorDto>> listAuthors(
            @PageableDefault(size = 20, sort = "lastName", direction = Sort.Direction.ASC) Pageable pageable
    ) {
        return ResponseEntity.ok(authorService.findAll(pageable));
    }

    /**
     * Loads one author including biography text.
     */
    @GetMapping("/{id}")
    @Operation(summary = "Get author by ID", description = "Returns full author profile. Public.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Author detail"),
        @ApiResponse(responseCode = "404", description = "Author not found")
    })
    public ResponseEntity<AuthorDto> getAuthor(@PathVariable UUID id) {
        return ResponseEntity.ok(authorService.getById(id));
    }
}
