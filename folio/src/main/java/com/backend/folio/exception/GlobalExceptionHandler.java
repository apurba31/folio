package com.backend.folio.exception;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.ConstraintViolationException;
import jakarta.validation.ValidationException;
import java.net.URI;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.security.oauth2.jwt.JwtValidationException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/**
 * Global exception mapper that returns RFC 7807 problem documents.
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    /**
     * Handles bean-validation failures for request bodies.
     *
     * @param ex validation exception
     * @param request current request
     * @return RFC 7807 problem
     */
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ProblemDetail handleMethodArgumentNotValid(
            MethodArgumentNotValidException ex,
            HttpServletRequest request
    ) {
        log.warn("Validation failed: {}", ex.getMessage());
        final ProblemDetail problem = baseProblem(HttpStatus.BAD_REQUEST, "Validation failed", request);
        final List<Map<String, Object>> errors = ex.getBindingResult()
                .getFieldErrors()
                .stream()
                .map(this::fieldErrorMap)
                .toList();
        problem.setProperty("errors", errors);
        return problem;
    }

    /**
     * Handles constraint violations from parameter-level validation.
     *
     * @param ex constraint violation exception
     * @param request current request
     * @return RFC 7807 problem
     */
    @ExceptionHandler(ConstraintViolationException.class)
    public ProblemDetail handleConstraintViolation(
            ConstraintViolationException ex,
            HttpServletRequest request
    ) {
        log.warn("Constraint violation: {}", ex.getMessage());
        return baseProblem(HttpStatus.BAD_REQUEST, "Request constraints were violated.", request);
    }

    /**
     * Handles programmatic validation failures (for example, invalid upload payloads).
     *
     * @param ex validation exception
     * @param request current request
     * @return RFC 7807 problem
     */
    @ExceptionHandler(ValidationException.class)
    public ProblemDetail handleJakartaValidation(ValidationException ex, HttpServletRequest request) {
        log.warn("Validation: {}", ex.getMessage());
        return baseProblem(HttpStatus.BAD_REQUEST, ex.getMessage(), request);
    }

    /**
     * Handles missing resources.
     *
     * @param ex not-found exception
     * @param request current request
     * @return RFC 7807 problem
     */
    @ExceptionHandler(ResourceNotFoundException.class)
    public ProblemDetail handleNotFound(ResourceNotFoundException ex, HttpServletRequest request) {
        log.warn("Resource not found: {}", ex.getMessage());
        return baseProblem(HttpStatus.NOT_FOUND, ex.getMessage(), request);
    }

    /**
     * Handles business conflicts.
     *
     * @param ex conflict exception
     * @param request current request
     * @return RFC 7807 problem
     */
    @ExceptionHandler(ConflictException.class)
    public ProblemDetail handleConflict(ConflictException ex, HttpServletRequest request) {
        log.warn("Conflict: {}", ex.getMessage());
        return baseProblem(HttpStatus.CONFLICT, ex.getMessage(), request);
    }

    /**
     * Handles forbidden business operations.
     *
     * @param ex forbidden operation exception
     * @param request current request
     * @return RFC 7807 problem
     */
    @ExceptionHandler(ForbiddenOperationException.class)
    public ProblemDetail handleForbidden(ForbiddenOperationException ex, HttpServletRequest request) {
        log.warn("Forbidden operation: {}", ex.getMessage());
        return baseProblem(HttpStatus.FORBIDDEN, ex.getMessage(), request);
    }

    /**
     * Handles persistence constraint violations and maps known constraints to user-safe messages.
     *
     * @param ex data integrity violation
     * @param request current request
     * @return RFC 7807 problem
     */
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ProblemDetail handleDataIntegrity(
            DataIntegrityViolationException ex,
            HttpServletRequest request
    ) {
        final String message = resolveDataIntegrityMessage(ex);
        log.warn("Data integrity violation: {}", message);
        return baseProblem(HttpStatus.CONFLICT, message, request);
    }

    /**
     * Handles JWT validation failures.
     *
     * @param ex JWT validation exception
     * @param request current request
     * @return RFC 7807 problem
     */
    @ExceptionHandler(JwtValidationException.class)
    public ProblemDetail handleJwtValidation(JwtValidationException ex, HttpServletRequest request) {
        log.warn("JWT validation failed: {}", ex.getMessage());
        return baseProblem(HttpStatus.UNAUTHORIZED, "Token validation failed.", request);
    }

    /**
     * Handles all uncaught exceptions with a generic 500 response.
     *
     * @param ex unexpected exception
     * @param request current request
     * @return RFC 7807 problem
     */
    @ExceptionHandler(Exception.class)
    public ProblemDetail handleFallback(Exception ex, HttpServletRequest request) {
        log.error("Unexpected server error", ex);
        return baseProblem(
                HttpStatus.INTERNAL_SERVER_ERROR,
                "An unexpected error occurred. Please try again later.",
                request
        );
    }

    private ProblemDetail baseProblem(HttpStatus status, String detail, HttpServletRequest request) {
        final ProblemDetail problem = ProblemDetail.forStatusAndDetail(status, detail);
        problem.setTitle(status.getReasonPhrase());
        problem.setInstance(URI.create(request.getRequestURI()));
        return problem;
    }

    private Map<String, Object> fieldErrorMap(FieldError fieldError) {
        return Map.of(
                "field", fieldError.getField(),
                "rejectedValue", Objects.toString(fieldError.getRejectedValue(), ""),
                "message", fieldError.getDefaultMessage()
        );
    }

    private String resolveDataIntegrityMessage(DataIntegrityViolationException ex) {
        final String message = ex.getMostSpecificCause() != null
                ? ex.getMostSpecificCause().getMessage()
                : ex.getMessage();
        if (message != null && message.contains("unique_book_review_per_user")) {
            return "You have already reviewed this book.";
        }
        return "The request conflicts with existing data constraints.";
    }
}
