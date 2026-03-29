package com.backend.folio.service;

import com.backend.folio.config.FolioProperties;
import jakarta.validation.ValidationException;
import java.io.IOException;
import java.time.Duration;
import java.util.Collection;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.HeadObjectRequest;
import software.amazon.awssdk.services.s3.model.NoSuchKeyException;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.GetObjectPresignRequest;
import software.amazon.awssdk.services.s3.presigner.model.PresignedGetObjectRequest;

/**
 * Handles book cover object storage operations against MinIO.
 */
@Service
public class MinioService {

    private static final Logger log = LoggerFactory.getLogger(MinioService.class);
    private static final long MAX_COVER_SIZE_BYTES = 5L * 1024 * 1024;
    private static final Map<String, String> EXTENSIONS = Map.of(
            "image/jpeg", "jpg",
            "image/png", "png",
            "image/webp", "webp"
    );

    private final S3Client s3Client;
    private final S3Presigner s3Presigner;
    private final FolioProperties props;

    /**
     * Creates a MinIO service.
     *
     * @param s3Client s3 client
     * @param s3Presigner s3 presigner
     * @param props typed Folio properties
     */
    public MinioService(S3Client s3Client, S3Presigner s3Presigner, FolioProperties props) {
        this.s3Client = s3Client;
        this.s3Presigner = s3Presigner;
        this.props = props;
    }

    /**
     * Uploads a validated cover image and returns object key.
     *
     * @param bookId target book id
     * @param file image file
     * @return object key
     */
    public String uploadBookCover(UUID bookId, MultipartFile file) {
        final String contentType = file.getContentType();
        final String extension = EXTENSIONS.get(contentType);
        if (extension == null) {
            throw new ValidationException("Only JPEG, PNG, WebP allowed");
        }
        if (file.getSize() > MAX_COVER_SIZE_BYTES) {
            throw new ValidationException("Cover image must be under 5MB");
        }
        final String key = "covers/" + bookId + "/" + UUID.randomUUID() + "." + extension;
        final PutObjectRequest request = PutObjectRequest.builder()
                .bucket(props.minio().bucketName())
                .key(key)
                .contentType(contentType)
                .contentLength(file.getSize())
                .build();
        try {
            s3Client.putObject(request, RequestBody.fromBytes(file.getBytes()));
            return key;
        } catch (IOException ex) {
            throw new ValidationException("Unable to read uploaded file bytes");
        }
    }

    /**
     * Generates a pre-signed download URL for an object key.
     *
     * @param key object key
     * @param ttl URL lifetime
     * @return signed URL or null when key is blank
     */
    /**
     * Returns true if an object exists for the key in the configured bucket.
     *
     * @param key object key
     * @return whether headObject succeeded
     */
    public boolean objectExists(String key) {
        if (key == null || key.isBlank()) {
            return false;
        }
        try {
            s3Client.headObject(HeadObjectRequest.builder()
                    .bucket(props.minio().bucketName())
                    .key(key)
                    .build());
            return true;
        } catch (NoSuchKeyException ex) {
            return false;
        }
    }

    /**
     * Uploads raw bytes as a cover object (overwrites if present).
     *
     * @param key object key
     * @param bytes file body
     * @param contentType e.g. image/jpeg
     */
    public void putCoverBytes(String key, byte[] bytes, String contentType) {
        if (key == null || key.isBlank()) {
            throw new ValidationException("Cover key is required");
        }
        if (bytes == null || bytes.length == 0) {
            throw new ValidationException("Cover body is empty");
        }
        final PutObjectRequest request = PutObjectRequest.builder()
                .bucket(props.minio().bucketName())
                .key(key)
                .contentType(contentType)
                .contentLength((long) bytes.length)
                .build();
        s3Client.putObject(request, RequestBody.fromBytes(bytes));
    }

    public String generatePresignedUrl(String key, Duration ttl) {
        if (key == null || key.isBlank()) {
            return null;
        }
        final GetObjectRequest getObjectRequest = GetObjectRequest.builder()
                .bucket(props.minio().bucketName())
                .key(key)
                .build();
        final GetObjectPresignRequest presignRequest = GetObjectPresignRequest.builder()
                .getObjectRequest(getObjectRequest)
                .signatureDuration(ttl)
                .build();
        final PresignedGetObjectRequest presignedUrl = s3Presigner.presignGetObject(presignRequest);
        return presignedUrl.url().toString();
    }

    /**
     * Presigns many object keys in one pass (one signing call per distinct key; skips null/blank).
     *
     * @param keys object keys referenced by catalog rows
     * @param ttl URL lifetime
     * @return map from key to URL; missing keys were null/blank
     */
    public Map<String, String> presignGetUrls(Collection<String> keys, Duration ttl) {
        if (keys == null || keys.isEmpty()) {
            return Map.of();
        }
        final Map<String, String> out = new HashMap<>();
        for (String key : keys) {
            if (key != null && !key.isBlank() && !out.containsKey(key)) {
                out.put(key, generatePresignedUrl(key, ttl));
            }
        }
        return out;
    }

    /**
     * Deletes a cover object.
     *
     * @param key object key
     */
    public void deleteBookCover(String key) {
        if (key == null || key.isBlank()) {
            return;
        }
        s3Client.deleteObject(DeleteObjectRequest.builder().bucket(props.minio().bucketName()).key(key).build());
        log.debug("Deleted cover: {}", key);
    }
}
