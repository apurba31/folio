package com.backend.folio.service;

import com.backend.folio.dto.GenreDto;
import com.backend.folio.dto.PageDto;
import com.backend.folio.mapper.BookMapper;
import com.backend.folio.repository.GenreRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Read-only genre taxonomy for filters and navigation.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class GenreService {

    private final GenreRepository genreRepository;
    private final BookMapper bookMapper;

    /**
     * Returns a page of genres sorted by display name.
     *
     * @param pageable paging and sort (default sort should keep name ascending)
     * @return page of genre DTOs
     */
    @Transactional(readOnly = true)
    @Cacheable(value = "genres", key = "#pageable.pageNumber + '-' + #pageable.pageSize")
    public PageDto<GenreDto> findAll(Pageable pageable) {
        log.debug("findAll genres: page={} size={}", pageable.getPageNumber(), pageable.getPageSize());
        final Page<GenreDto> page =
                genreRepository.findAllPagedOrderByName(pageable).map(bookMapper::toGenreDto);
        return PageDto.from(page);
    }
}
