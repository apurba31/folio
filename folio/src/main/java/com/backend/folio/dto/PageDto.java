package com.backend.folio.dto;

import java.util.List;
import org.springframework.data.domain.Page;

/**
 * Stable pagination envelope for JSON clients (mirrors Spring {@link Page}).
 *
 * @param <T> element type
 */
public record PageDto<T>(
        List<T> content,
        int page,
        int size,
        long totalElements,
        int totalPages,
        boolean first,
        boolean last) {

    /**
     * Converts a Spring Data page into a {@link PageDto}.
     *
     * @param page source page
     * @param <T> element type
     * @return page DTO
     */
    public static <T> PageDto<T> from(Page<T> page) {
        return new PageDto<>(
                page.getContent(),
                page.getNumber(),
                page.getSize(),
                page.getTotalElements(),
                page.getTotalPages(),
                page.isFirst(),
                page.isLast());
    }
}
