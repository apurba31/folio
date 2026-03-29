package com.backend.folio.config;

import java.net.URI;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.Order;
import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.S3Configuration;
import software.amazon.awssdk.services.s3.model.CreateBucketRequest;
import software.amazon.awssdk.services.s3.model.HeadBucketRequest;
import software.amazon.awssdk.services.s3.model.NoSuchBucketException;
import software.amazon.awssdk.services.s3.model.S3Exception;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;

/**
 * Creates MinIO-compatible S3 beans and ensures the bucket exists.
 */
@Configuration
public class MinioConfig {

    private static final Logger log = LoggerFactory.getLogger(MinioConfig.class);
    private final FolioProperties props;

    /**
     * Creates a new MinIO configuration.
     *
     * @param props typed Folio properties
     */
    public MinioConfig(FolioProperties props) {
        this.props = props;
    }

    /**
     * Creates the S3 client configured for MinIO.
     *
     * @return S3 client
     */
    @Bean
    public S3Client s3Client() {
        return S3Client.builder()
                .endpointOverride(URI.create(props.minio().endpoint()))
                .credentialsProvider(StaticCredentialsProvider.create(
                        AwsBasicCredentials.create(props.minio().accessKey(), props.minio().secretKey())))
                .region(Region.US_EAST_1) // MinIO ignores region but SDK requires one.
                .forcePathStyle(true) // MinIO requires path-style access.
                .build();
    }

    /**
     * Creates presigner for temporary download URLs.
     *
     * @return S3 presigner
     */
    @Bean
    public S3Presigner s3Presigner() {
        return S3Presigner.builder()
                .endpointOverride(URI.create(props.minio().endpoint()))
                .credentialsProvider(StaticCredentialsProvider.create(
                        AwsBasicCredentials.create(props.minio().accessKey(), props.minio().secretKey())))
                .region(Region.US_EAST_1)
                .serviceConfiguration(
                        S3Configuration.builder().pathStyleAccessEnabled(true).build())
                .build();
    }

    /**
     * Ensures the target bucket exists on application startup.
     *
     * @param client configured S3 client
     * @return startup runner
     */
    @Bean
    @Order(1)
    @ConditionalOnProperty(name = "folio.minio.ensure-bucket", havingValue = "true", matchIfMissing = true)
    public ApplicationRunner ensureBucketExistsRunner(S3Client client) {
        return args -> {
            final String bucket = props.minio().bucketName();
            try {
                client.headBucket(HeadBucketRequest.builder().bucket(bucket).build());
            } catch (NoSuchBucketException ex) {
                client.createBucket(CreateBucketRequest.builder().bucket(bucket).build());
                log.info("Created MinIO bucket '{}'.", bucket);
            } catch (S3Exception ex) {
                if (ex.statusCode() == 403) {
                    throw new IllegalStateException(
                            "MinIO / S3 returned 403 Forbidden on HeadBucket — credentials do not match the server. "
                                    + "Use the same values as Docker: MINIO_ROOT_USER / MINIO_ROOT_PASSWORD "
                                    + "(or set MINIO_ACCESS_KEY / MINIO_SECRET_KEY explicitly). "
                                    + "Endpoint: "
                                    + props.minio().endpoint()
                                    + ", bucket: "
                                    + bucket,
                            ex);
                }
                throw ex;
            }
        };
    }
}
