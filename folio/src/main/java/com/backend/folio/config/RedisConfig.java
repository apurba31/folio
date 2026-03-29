package com.backend.folio.config;

import com.fasterxml.jackson.annotation.JsonTypeInfo;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.jsontype.impl.LaissezFaireSubTypeValidator;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import java.time.Duration;
import java.util.Map;
import org.springframework.cache.CacheManager;
import org.springframework.cache.concurrent.ConcurrentMapCacheManager;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.boot.autoconfigure.condition.ConditionalOnBean;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.redis.cache.RedisCacheConfiguration;
import org.springframework.data.redis.cache.RedisCacheManager;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.data.redis.serializer.Jackson2JsonRedisSerializer;
import org.springframework.data.redis.serializer.RedisSerializationContext;
import org.springframework.data.redis.serializer.StringRedisSerializer;

/**
 * Configures Redis-backed Spring Cache behavior for Folio.
 */
@Configuration
@EnableCaching
public class RedisConfig {

    /**
     * Creates the cache manager with cache-specific TTL policies.
     *
     * @param connectionFactory redis connection factory
     * @return cache manager
     */
    @Bean
    @ConditionalOnBean(RedisConnectionFactory.class)
    public CacheManager cacheManager(RedisConnectionFactory connectionFactory) {
        // JDK serialization stores Java class metadata and is brittle across deployments.
        // JSON keeps cache entries readable in redis-cli and resilient to package refactors.
        final Jackson2JsonRedisSerializer<Object> serializer =
                new Jackson2JsonRedisSerializer<>(cacheObjectMapper(), Object.class);

        final RedisCacheConfiguration defaultConfig = RedisCacheConfiguration.defaultCacheConfig()
                .entryTtl(Duration.ofMinutes(10))
                .disableCachingNullValues()
                .prefixCacheNameWith("folio::")
                .serializeKeysWith(RedisSerializationContext.SerializationPair.fromSerializer(new StringRedisSerializer()))
                .serializeValuesWith(RedisSerializationContext.SerializationPair.fromSerializer(serializer));

        final Map<String, RedisCacheConfiguration> cacheConfigs = Map.of(
                "books-detail", defaultConfig.entryTtl(Duration.ofMinutes(20)),
                "books-list", defaultConfig.entryTtl(Duration.ofMinutes(5)),
                "genres", defaultConfig.entryTtl(Duration.ofHours(2)),
                "authors", defaultConfig.entryTtl(Duration.ofHours(1)),
                "member-profiles", defaultConfig.entryTtl(Duration.ofMinutes(15)),
                "admin-stats", defaultConfig.entryTtl(Duration.ofMinutes(5))
        );

        return RedisCacheManager.builder(connectionFactory)
                .cacheDefaults(defaultConfig)
                .withInitialCacheConfigurations(cacheConfigs)
                .build();
    }

    /**
     * Provides in-memory cache manager fallback for environments without Redis.
     *
     * @return simple concurrent-map cache manager
     */
    @Bean
    @ConditionalOnMissingBean(CacheManager.class)
    public CacheManager fallbackCacheManager() {
        return new ConcurrentMapCacheManager();
    }

    private ObjectMapper cacheObjectMapper() {
        final ObjectMapper objectMapper = new ObjectMapper();
        objectMapper.registerModule(new JavaTimeModule());
        objectMapper.activateDefaultTyping(
                LaissezFaireSubTypeValidator.instance,
                ObjectMapper.DefaultTyping.NON_FINAL,
                JsonTypeInfo.As.PROPERTY
        );
        return objectMapper;
    }
}
