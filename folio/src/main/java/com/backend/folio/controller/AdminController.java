package com.backend.folio.controller;

import com.backend.folio.dto.AddCopyRequest;
import com.backend.folio.dto.AdminStatsDto;
import com.backend.folio.dto.LibraryCopyDto;
import com.backend.folio.dto.OverdueLoanDto;
import com.backend.folio.dto.PageDto;
import com.backend.folio.dto.UpdateCopyRequest;
import com.backend.folio.service.AdminService;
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
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

/**
 * Admin-only operations (ROLE_ADMIN). Example curls (replace token and ids):
 *
 * <pre>
 * curl -s http://localhost:8080/api/admin/stats -H "Authorization: Bearer $ADMIN_TOKEN"
 * curl -s "http://localhost:8080/api/admin/loans/overdue?page=0&amp;size=10" -H "Authorization: Bearer $ADMIN_TOKEN"
 * curl -s -X POST http://localhost:8080/api/admin/copies -H "Authorization: Bearer $ADMIN_TOKEN" \
 *   -H "Content-Type: application/json" \
 *   -d '{"bookId":"BOOK-UUID","barcode":"NEW-BAR-001","status":"AVAILABLE"}'
 * curl -s -X PUT http://localhost:8080/api/admin/copies/COPY-UUID -H "Authorization: Bearer $ADMIN_TOKEN" \
 *   -H "Content-Type: application/json" -d '{"status":"MAINTENANCE"}'
 * curl -s -o /dev/null -w "%{http_code}" -X DELETE http://localhost:8080/api/admin/copies/COPY-UUID \
 *   -H "Authorization: Bearer $ADMIN_TOKEN"
 * </pre>
 */
@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
@Tag(name = "Admin", description = "Admin-only operations. Requires ROLE_ADMIN.")
public class AdminController {

    private final AdminService adminService;

    @GetMapping("/stats")
    @Operation(
            summary = "System stats — books, loans, overdue, active members, top genres",
            description = "Aggregates counts and last-7-day loan histogram. Cached under admin-stats.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Admin statistics payload"),
        @ApiResponse(responseCode = "403", description = "Caller is not ROLE_ADMIN")
    })
    public ResponseEntity<AdminStatsDto> getStats() {
        return ResponseEntity.ok(adminService.getStats());
    }

    @GetMapping("/loans/overdue")
    @Operation(
            summary = "Paginated overdue loans with member names and projected fine amounts",
            description = "Loans not returned with due date in the past. Fine is projected from configured cents per day.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Page of overdue loans"),
        @ApiResponse(responseCode = "403", description = "Caller is not ROLE_ADMIN")
    })
    public ResponseEntity<PageDto<OverdueLoanDto>> getOverdueLoans(
            @PageableDefault(size = 20, sort = "dueAt", direction = Sort.Direction.ASC) Pageable pageable) {
        return ResponseEntity.ok(adminService.getOverdueLoans(pageable));
    }

    @PostMapping("/copies")
    @Operation(summary = "Add a physical copy of a book to the library")
    @ApiResponses({
        @ApiResponse(responseCode = "201", description = "Copy added"),
        @ApiResponse(responseCode = "403", description = "Caller is not ROLE_ADMIN"),
        @ApiResponse(responseCode = "404", description = "Book not found"),
        @ApiResponse(responseCode = "409", description = "Duplicate barcode")
    })
    public ResponseEntity<LibraryCopyDto> addCopy(@Valid @RequestBody AddCopyRequest request) {
        final LibraryCopyDto copy = adminService.addCopy(request);
        final URI location =
                ServletUriComponentsBuilder.fromCurrentContextPath()
                        .path("/api/admin/copies/{id}")
                        .buildAndExpand(copy.id())
                        .toUri();
        return ResponseEntity.created(location).body(copy);
    }

    @PutMapping("/copies/{copyId}")
    @Operation(summary = "Update copy barcode or circulation status")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Copy updated"),
        @ApiResponse(responseCode = "403", description = "Caller is not ROLE_ADMIN"),
        @ApiResponse(responseCode = "404", description = "Copy not found"),
        @ApiResponse(responseCode = "409", description = "Duplicate barcode")
    })
    public ResponseEntity<LibraryCopyDto> updateCopy(
            @PathVariable UUID copyId, @RequestBody UpdateCopyRequest request) {
        return ResponseEntity.ok(adminService.updateCopy(copyId, request));
    }

    @DeleteMapping("/copies/{copyId}")
    @Operation(
            summary = "Decommission a copy",
            description = "Fails if the copy has an active (unreturned) loan.")
    @ApiResponses({
        @ApiResponse(responseCode = "204", description = "Copy removed"),
        @ApiResponse(responseCode = "403", description = "Caller is not ROLE_ADMIN"),
        @ApiResponse(responseCode = "404", description = "Copy not found"),
        @ApiResponse(responseCode = "409", description = "Copy is on loan")
    })
    public ResponseEntity<Void> deleteCopy(@PathVariable UUID copyId) {
        adminService.deleteCopy(copyId);
        return ResponseEntity.noContent().build();
    }
}
