package com.backend.folio.controller;

import com.backend.folio.dto.CheckoutRequest;
import com.backend.folio.dto.LoanRecordDto;
import com.backend.folio.dto.PageDto;
import com.backend.folio.service.LoanService;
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
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

/**
 * Circulation endpoints for borrowing and returning physical copies.
 */
@RestController
@RequestMapping("/api/loans")
@RequiredArgsConstructor
@Tag(name = "Loans", description = "Borrow and return books")
public class LoanController {

    private final LoanService loanService;

    /**
     * Creates a loan for the first available copy of the requested book.
     */
    @PostMapping("/checkout")
    @Operation(
            summary = "Borrow a book",
            description = "Creates a loan for the first available copy. Due date = today + configured loan days."
    )
    @ApiResponses({
        @ApiResponse(responseCode = "201", description = "Loan created"),
        @ApiResponse(responseCode = "401", description = "Not authenticated"),
        @ApiResponse(responseCode = "404", description = "Book not found"),
        @ApiResponse(responseCode = "409", description = "No copies available or already borrowed")
    })
    public ResponseEntity<LoanRecordDto> checkout(
            @Valid @RequestBody CheckoutRequest request,
            Authentication auth) {

        final LoanRecordDto loan = loanService.checkoutBook(request.bookId(), auth.getName());
        final URI location = ServletUriComponentsBuilder.fromCurrentContextPath()
                .path("/api/loans/{id}")
                .buildAndExpand(loan.id())
                .toUri();
        return ResponseEntity.created(location).body(loan);
    }

    /**
     * Returns a copy, calculates any late fee, and triggers hold fulfillment.
     */
    @PutMapping("/{loanId}/return")
    @Operation(
            summary = "Return a borrowed book",
            description = "Calculates overdue fine if past due. LIBRARIAN or ADMIN may return any loan."
    )
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Loan marked returned"),
        @ApiResponse(responseCode = "401", description = "Not authenticated"),
        @ApiResponse(responseCode = "403", description = "Not the loan owner and not staff"),
        @ApiResponse(responseCode = "404", description = "Loan not found"),
        @ApiResponse(responseCode = "409", description = "Already returned")
    })
    public ResponseEntity<LoanRecordDto> returnBook(
            @PathVariable UUID loanId,
            Authentication auth) {

        final boolean isLibrarian = auth.getAuthorities().stream()
                .anyMatch(
                        a -> "ROLE_LIBRARIAN".equals(a.getAuthority())
                                || "ROLE_ADMIN".equals(a.getAuthority()));

        return ResponseEntity.ok(loanService.returnBook(loanId, auth.getName(), isLibrarian));
    }

    /**
     * Lists the caller's active loans sorted by due date.
     */
    @GetMapping("/my")
    @Operation(summary = "Get my active loans", description = "Paginated active loans, soonest due first.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Page of active loans with urgency (OK, SOON, OVERDUE)"),
        @ApiResponse(responseCode = "401", description = "Not authenticated")
    })
    public ResponseEntity<PageDto<LoanRecordDto>> getMyLoans(
            Authentication auth,
            @PageableDefault(size = 20, sort = "dueAt", direction = Sort.Direction.ASC) Pageable pageable) {
        return ResponseEntity.ok(loanService.getMyLoans(auth.getName(), pageable));
    }

    /**
     * Staff-only overdue report.
     */
    @GetMapping("/overdue")
    @PreAuthorize("hasAnyRole('LIBRARIAN', 'ADMIN')")
    @Operation(summary = "Get all overdue loans — LIBRARIAN or ADMIN only")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Page of overdue loans"),
        @ApiResponse(responseCode = "401", description = "Not authenticated"),
        @ApiResponse(responseCode = "403", description = "Insufficient role")
    })
    public ResponseEntity<PageDto<LoanRecordDto>> getOverdueLoans(
            @PageableDefault(size = 20, sort = "dueAt", direction = Sort.Direction.ASC) Pageable pageable) {
        return ResponseEntity.ok(loanService.getOverdueLoans(pageable));
    }
}
