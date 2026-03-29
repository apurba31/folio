package com.backend.folio.controller;

import com.backend.folio.dto.PageDto;
import com.backend.folio.dto.ReadingListSummaryDto;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Reading lists — member-owned lists of books.
 *
 * <p>Full CRUD is not wired yet; {@code /my} and {@code /public} return empty pages so the SPA
 * does not 404/500 while the feature is built out.
 */
@RestController
@RequestMapping("/api/reading-lists")
@Tag(name = "Reading lists", description = "Member reading lists (stub list endpoints)")
public class ReadingListController {

    /**
     * Paginated lists for the signed-in user (empty until persistence is connected).
     */
    @GetMapping("/my")
    @Operation(summary = "My reading lists")
    @ApiResponse(responseCode = "200", description = "Page of lists (may be empty)")
    public ResponseEntity<PageDto<ReadingListSummaryDto>> getMyLists(
            @SuppressWarnings("unused") Authentication auth,
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC)
                    Pageable pageable) {
        return ResponseEntity.ok(emptyPage(pageable));
    }

    /**
     * Public lists feed (empty until persistence is connected).
     */
    @GetMapping("/public")
    @Operation(summary = "Public reading lists")
    @ApiResponse(responseCode = "200", description = "Page of public lists (may be empty)")
    public ResponseEntity<PageDto<ReadingListSummaryDto>> getPublicLists(
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC)
                    Pageable pageable) {
        return ResponseEntity.ok(emptyPage(pageable));
    }

    private static PageDto<ReadingListSummaryDto> emptyPage(Pageable pageable) {
        final List<ReadingListSummaryDto> content = List.of();
        final int page = pageable.getPageNumber();
        final int size = pageable.getPageSize();
        return new PageDto<>(content, page, size, 0L, 0, true, true);
    }
}
