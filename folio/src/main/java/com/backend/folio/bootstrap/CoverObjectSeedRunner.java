package com.backend.folio.bootstrap;

import com.backend.folio.service.MinioService;
import java.util.List;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

/**
 * On startup, uploads generated placeholder JPEGs for seed catalog keys when
 * {@code folio.seed-covers.enabled=true}. Matches {@code cover_object_key} values
 * in {@code db/migration/V3__seed_data.sql}.
 */
@Component
@Order(2)
@ConditionalOnProperty(name = "folio.seed-covers.enabled", havingValue = "true")
@Slf4j
public class CoverObjectSeedRunner implements ApplicationRunner {

    /** Keys referenced by {@code V3__seed_data.sql}. */
    private static final List<String> SEED_COVER_KEYS = List.of(
            "covers/meditations/main.jpg",
            "covers/discourses/main.jpg",
            "covers/enchiridion/main.jpg",
            "covers/labyrinths/main.jpg",
            "covers/aleph/main.jpg",
            "covers/invisible-cities/main.jpg",
            "covers/winters-night/main.jpg",
            "covers/disquiet/main.jpg",
            "covers/geb/main.jpg",
            "covers/strange-loop/main.jpg",
            "covers/glass-bead-game/main.jpg",
            "covers/steppenwolf/main.jpg",
            "covers/letters-young-poet/main.jpg",
            "covers/duino-elegies/main.jpg",
            "covers/neruda-twenty/main.jpg",
            "covers/residence-on-earth/main.jpg",
            "covers/hero-thousand-faces/main.jpg",
            "covers/masks-primitive/main.jpg",
            "covers/masks-oriental/main.jpg",
            "covers/italian-folktales/main.jpg");

    private final MinioService minioService;
    private final boolean skipIfExists;

    /**
     * @param minioService storage
     * @param skipIfExists when true, do not overwrite existing objects
     */
    public CoverObjectSeedRunner(
            MinioService minioService,
            @Value("${folio.seed-covers.skip-if-exists:true}") boolean skipIfExists) {
        this.minioService = minioService;
        this.skipIfExists = skipIfExists;
    }

    @Override
    public void run(ApplicationArguments args) {
        log.info(
                "Folio seed covers: checking {} object key(s), skip-if-exists={}",
                SEED_COVER_KEYS.size(),
                skipIfExists);
        int uploaded = 0;
        int skipped = 0;
        for (String key : SEED_COVER_KEYS) {
            if (skipIfExists && minioService.objectExists(key)) {
                skipped++;
                continue;
            }
            final byte[] jpeg = CoverPlaceholderGenerator.jpegForObjectKey(key);
            minioService.putCoverBytes(key, jpeg, "image/jpeg");
            uploaded++;
        }
        log.info("Folio seed covers finished: uploaded={}, skipped={}", uploaded, skipped);
    }
}
