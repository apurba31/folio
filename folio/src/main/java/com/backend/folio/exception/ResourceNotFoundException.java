package com.backend.folio.exception;

/**
 * Exception thrown when a requested resource cannot be found.
 */
public class ResourceNotFoundException extends RuntimeException {

    /**
     * Creates a new resource not found exception.
     *
     * @param message exception detail message
     */
    public ResourceNotFoundException(String message) {
        super(message);
    }

    /**
     * Creates a not-found exception with a stable resource label and identifier.
     *
     * @param resourceType human-readable resource name (for example, {@code Book})
     * @param id primary key value
     */
    public ResourceNotFoundException(String resourceType, Object id) {
        super(resourceType + " not found with id " + id);
    }
}
