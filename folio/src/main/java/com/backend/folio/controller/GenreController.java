package com.backend.folio.controller;

import com.backend.folio.dto.GenreDto;
import com.backend.folio.dto.PageDto;
import com.backend.folio.service.GenreService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Public genre taxonomy for filters and discovery UI.
 */
@RestController
@RequestMapping("/api/genres")
@RequiredArgsConstructor
@Tag(name = "Genres", description = "Book genre taxonomy")
public class GenreController {

    private final GenreService genreService;

    /**
     * Paginated genres sorted by name.
     */
    @GetMapping
    @Operation(
            summary = "List genres",
            description = "Paginated genres with slug, ordered by name. Cached under genres. Public.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Page of genres"),
        @ApiResponse(responseCode = "400", description = "Invalid paging parameters")
    })
    public ResponseEntity<PageDto<GenreDto>> listGenres(
            @PageableDefault(size = 50) Pageable pageable) {
        return ResponseEntity.ok(genreService.findAll(pageable));
    }
}
