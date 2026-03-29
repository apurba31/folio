package com.backend.folio.controller;

import com.backend.folio.dto.HoldDto;
import com.backend.folio.dto.PageDto;
import com.backend.folio.dto.PlaceHoldRequest;
import com.backend.folio.service.HoldService;
import io.swagger.v3.oas.annotations.Operation;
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
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

/**
 * Waitlist endpoints for books with no available copies.
 */
@RestController
@RequestMapping("/api/holds")
@RequiredArgsConstructor
@Tag(name = "Holds", description = "Join the waitlist for unavailable books")
public class HoldController {

    private final HoldService holdService;

    /**
     * Places a hold when the title has zero available copies.
     */
    @PostMapping
    @Operation(
            summary = "Place a hold on an unavailable book",
            description = "Only works when 0 copies are available. Returns queue position.")
    @ApiResponses({
        @ApiResponse(responseCode = "201", description = "Hold placed with queue position"),
        @ApiResponse(responseCode = "401", description = "Not authenticated"),
        @ApiResponse(responseCode = "404", description = "Book not found"),
        @ApiResponse(
                responseCode = "409",
                description = "Copies available, duplicate hold, or max concurrent holds reached")
    })
    public ResponseEntity<HoldDto> placeHold(
            @Valid @RequestBody PlaceHoldRequest request, Authentication auth) {

        final HoldDto hold = holdService.placeHold(request.bookId(), auth.getName());
        final URI location = ServletUriComponentsBuilder.fromCurrentContextPath()
                .path("/api/holds/{id}")
                .buildAndExpand(hold.id())
                .toUri();
        return ResponseEntity.created(location).body(hold);
    }

    /**
     * Cancels a hold. Staff may cancel any member's hold.
     */
    @DeleteMapping("/{holdId}")
    @Operation(summary = "Cancel a hold", description = "LIBRARIAN or ADMIN may cancel any hold.")
    @ApiResponses({
        @ApiResponse(responseCode = "204", description = "Cancelled"),
        @ApiResponse(responseCode = "401", description = "Not authenticated"),
        @ApiResponse(responseCode = "403", description = "Not the hold owner and not staff"),
        @ApiResponse(responseCode = "404", description = "Hold not found"),
        @ApiResponse(responseCode = "409", description = "Hold is not in ACTIVE state")
    })
    public ResponseEntity<Void> cancelHold(@PathVariable UUID holdId, Authentication auth) {
        final boolean isLibrarian = auth.getAuthorities().stream()
                .anyMatch(
                        a -> "ROLE_LIBRARIAN".equals(a.getAuthority())
                                || "ROLE_ADMIN".equals(a.getAuthority()));
        holdService.cancelHold(holdId, auth.getName(), isLibrarian);
        return ResponseEntity.noContent().build();
    }

    /**
     * Paginated active holds for the caller.
     */
    @GetMapping("/my")
    @Operation(summary = "Get my active holds with queue positions")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Page of active holds"),
        @ApiResponse(responseCode = "401", description = "Not authenticated")
    })
    public ResponseEntity<PageDto<HoldDto>> getMyHolds(
            Authentication auth,
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.ASC) Pageable pageable) {
        return ResponseEntity.ok(holdService.getMyHolds(auth.getName(), pageable));
    }
}
