package com.backend.folio.controller;

import com.backend.folio.dto.MemberProfileDto;
import com.backend.folio.dto.UpdateProfileRequest;
import com.backend.folio.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Current user profile — primary contract for the frontend right after Google login.
 */
@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
@Tag(name = "Users", description = "Current user profile — called by frontend after Google login")
public class UserController {

    private final UserService userService;

    @GetMapping("/me")
    @Operation(
            summary = "Get current user profile",
            description =
                    """
                    Called by the frontend immediately after Google login.
                    Returns the user's Folio profile including their role.
                    If this is the user's first login, UserSyncService will have
                    already created a ROLE_MEMBER profile during JWT validation.
                    Requires: valid Google ID token as Bearer token.
                    """
    )
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Current user profile with role"),
        @ApiResponse(responseCode = "401", description = "No or invalid Bearer token"),
        @ApiResponse(responseCode = "404", description = "Profile not found (sync should create on login)")
    })
    public ResponseEntity<MemberProfileDto> getMe(Authentication authentication) {
        final String googleSub = authentication.getName();
        return ResponseEntity.ok(userService.getProfile(googleSub));
    }

    @PutMapping("/me")
    @Operation(
            summary = "Update display name and bio",
            description = "Cannot change role, email, or googleSub — those are immutable."
    )
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Updated profile"),
        @ApiResponse(responseCode = "400", description = "Validation error"),
        @ApiResponse(responseCode = "401", description = "Not authenticated")
    })
    public ResponseEntity<MemberProfileDto> updateMe(
            Authentication authentication, @Valid @RequestBody UpdateProfileRequest request) {
        final String googleSub = authentication.getName();
        return ResponseEntity.ok(userService.updateProfile(googleSub, request));
    }
}
