package com.backend.folio.exception;

/**
 * Exception thrown when a business conflict occurs.
 */
public class ConflictException extends RuntimeException {

    /**
     * Creates a new conflict exception.
     *
     * @param message exception detail message
     */
    public ConflictException(String message) {
        super(message);
    }
}
