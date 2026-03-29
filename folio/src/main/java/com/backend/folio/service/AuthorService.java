package com.backend.folio.service;

import com.backend.folio.dto.AuthorDto;
import com.backend.folio.dto.PageDto;
import com.backend.folio.exception.ResourceNotFoundException;
import com.backend.folio.mapper.BookMapper;
import com.backend.folio.model.Author;
import com.backend.folio.repository.AuthorRepository;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Read-only author directory for catalog linking.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class AuthorService {

    private final AuthorRepository authorRepository;
    private final BookMapper bookMapper;

    /**
     * Paginated authors ordered by last name, then first name.
     *
     * @param pageable paging
     * @return page of author DTOs
     */
    @Transactional(readOnly = true)
    public PageDto<AuthorDto> findAll(Pageable pageable) {
        log.debug("findAll authors: pageable={}", pageable);
        final Page<Author> page = authorRepository.findAllByOrderByLastNameAscFirstNameAsc(pageable);
        final Page<AuthorDto> dtoPage = page.map(bookMapper::toAuthorDto);
        return PageDto.from(dtoPage);
    }

    /**
     * Loads a single author by id (full bio).
     *
     * @param id author id
     * @return author DTO
     */
    @Transactional(readOnly = true)
    @Cacheable(value = "authors", key = "#id")
    public AuthorDto getById(UUID id) {
        log.debug("getAuthorById: id={}", id);
        final Author author = authorRepository
                .findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Author", id));
        return bookMapper.toAuthorDto(author);
    }
}
