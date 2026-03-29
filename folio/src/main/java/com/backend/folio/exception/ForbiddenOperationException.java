package com.backend.folio.exception;

/**
 * Exception thrown when an operation is forbidden by business policy.
 */
public class ForbiddenOperationException extends RuntimeException {

    /**
     * Creates a new forbidden operation exception.
     *
     * @param message exception detail message
     */
    public ForbiddenOperationException(String message) {
        super(message);
    }
}
