package com.backend.folio.controller;

import com.backend.folio.dto.CreateReviewRequest;
import com.backend.folio.dto.PageDto;
import com.backend.folio.dto.ReviewDto;
import com.backend.folio.service.ReviewService;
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
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

/**
 * Book review CRUD and librarian moderation.
 */
@RestController
@RequiredArgsConstructor
@Tag(name = "Reviews", description = "Book reviews and ratings")
public class ReviewController {

    private final ReviewService reviewService;

    /**
     * Public paginated reviews for a book.
     */
    @GetMapping("/api/books/{bookId}/reviews")
    @Operation(summary = "Get paginated reviews for a book — public")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Page of published reviews"),
        @ApiResponse(responseCode = "404", description = "Book not found")
    })
    public ResponseEntity<PageDto<ReviewDto>> getBookReviews(
            @PathVariable UUID bookId,
            @PageableDefault(size = 5, sort = "createdAt", direction = Sort.Direction.DESC)
                    Pageable pageable) {
        return ResponseEntity.ok(reviewService.getBookReviews(bookId, pageable));
    }

    /**
     * Creates a review for the authenticated member.
     */
    @PostMapping("/api/books/{bookId}/reviews")
    @Operation(summary = "Add a review — MEMBER+. One review per book per user.")
    @ApiResponses({
        @ApiResponse(responseCode = "201", description = "Review created"),
        @ApiResponse(responseCode = "400", description = "Validation error"),
        @ApiResponse(responseCode = "401", description = "Not authenticated"),
        @ApiResponse(responseCode = "404", description = "Book or profile not found"),
        @ApiResponse(responseCode = "409", description = "Already reviewed this book")
    })
    public ResponseEntity<ReviewDto> addReview(
            @PathVariable UUID bookId,
            @Valid @RequestBody CreateReviewRequest request,
            Authentication auth) {
        final ReviewDto review = reviewService.addReview(bookId, auth.getName(), request);
        final URI location = ServletUriComponentsBuilder.fromCurrentContextPath()
                .path("/api/reviews/{id}")
                .buildAndExpand(review.id())
                .toUri();
        return ResponseEntity.created(location).body(review);
    }

    /**
     * Updates the caller's review.
     */
    @PutMapping("/api/reviews/{reviewId}")
    @Operation(summary = "Update your review")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Review updated"),
        @ApiResponse(responseCode = "400", description = "Validation error"),
        @ApiResponse(responseCode = "401", description = "Not authenticated"),
        @ApiResponse(responseCode = "403", description = "Not the review owner"),
        @ApiResponse(responseCode = "404", description = "Review, book, or profile not found"),
        @ApiResponse(responseCode = "409", description = "Review does not belong to the given book")
    })
    public ResponseEntity<ReviewDto> updateReview(
            @PathVariable UUID reviewId,
            @RequestParam UUID bookId,
            @Valid @RequestBody CreateReviewRequest request,
            Authentication auth) {
        return ResponseEntity.ok(
                reviewService.updateReview(reviewId, bookId, auth.getName(), request));
    }

    /**
     * Deletes a review (owner or librarian/admin).
     */
    @DeleteMapping("/api/reviews/{reviewId}")
    @Operation(summary = "Delete a review — owner or LIBRARIAN+")
    @ApiResponses({
        @ApiResponse(responseCode = "204", description = "Deleted"),
        @ApiResponse(responseCode = "401", description = "Not authenticated"),
        @ApiResponse(responseCode = "403", description = "Not the owner and not staff"),
        @ApiResponse(responseCode = "404", description = "Review not found")
    })
    public ResponseEntity<Void> deleteReview(
            @PathVariable UUID reviewId, Authentication auth) {
        final boolean isLibrarian = auth.getAuthorities().stream()
                .anyMatch(
                        a -> "ROLE_LIBRARIAN".equals(a.getAuthority())
                                || "ROLE_ADMIN".equals(a.getAuthority()));
        reviewService.deleteReview(reviewId, auth.getName(), isLibrarian);
        return ResponseEntity.noContent().build();
    }

    /**
     * Flags a review for moderation.
     */
    @PutMapping("/api/reviews/{reviewId}/flag")
    @PreAuthorize("hasAnyAuthority('ROLE_LIBRARIAN', 'ROLE_ADMIN')")
    @Operation(summary = "Flag a review for moderation — LIBRARIAN+")
    @ApiResponses({
        @ApiResponse(responseCode = "204", description = "Review flagged"),
        @ApiResponse(responseCode = "401", description = "Not authenticated"),
        @ApiResponse(responseCode = "403", description = "Insufficient role"),
        @ApiResponse(responseCode = "404", description = "Review not found")
    })
    public ResponseEntity<Void> flagReview(@PathVariable UUID reviewId) {
        reviewService.flagReview(reviewId);
        return ResponseEntity.noContent().build();
    }
}
