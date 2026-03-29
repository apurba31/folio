package com.backend.folio.config;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

/**
 * Strongly typed Folio application configuration.
 *
 * @param google Google OAuth client settings
 * @param minio MinIO/S3 storage settings
 * @param loan loan policy settings
 * @param hold hold policy settings
 * @param cors CORS settings
 */
@Validated
@ConfigurationProperties(prefix = "folio")
public record FolioProperties(
        @Valid Google google,
        @Valid Minio minio,
        @Valid Loan loan,
        @Valid Hold hold,
        @Valid Cors cors
) {

    /**
     * Google Identity Platform settings.
     *
     * @param clientId Google OAuth2 client id expected in JWT audience
     */
    public record Google(@NotBlank String clientId) {
    }

    /**
     * MinIO settings for object storage.
     *
     * @param endpoint endpoint URL
     * @param accessKey access key
     * @param secretKey secret key
     * @param bucketName bucket name
     * @param presignedUrlTtlMinutes pre-signed URL TTL in minutes
     */
    public record Minio(
            @NotBlank String endpoint,
            @NotBlank String accessKey,
            @NotBlank String secretKey,
            @NotBlank String bucketName,
            @Min(1) long presignedUrlTtlMinutes
    ) {
    }

    /**
     * Loan policy settings.
     *
     * @param durationDays default loan duration
     * @param fineCentsPerDay late fine amount per day in cents
     */
    public record Loan(@Min(1) int durationDays, @Min(0) int fineCentsPerDay) {
    }

    /**
     * Hold policy settings.
     *
     * @param maxConcurrentPerUser maximum active holds per user
     * @param expiryDays default hold expiration in days
     */
    public record Hold(@Min(1) int maxConcurrentPerUser, @Min(1) int expiryDays) {
    }

    /**
     * CORS policy settings.
     *
     * @param allowedOrigins list of allowed origins
     */
    public record Cors(@NotEmpty List<@NotBlank String> allowedOrigins) {
    }
}
