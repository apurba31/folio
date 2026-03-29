package com.backend.folio.mapper;

import com.backend.folio.dto.AuthorDto;
import com.backend.folio.dto.BookDetailDto;
import com.backend.folio.dto.BookSummaryDto;
import com.backend.folio.dto.GenreDto;
import com.backend.folio.dto.PublisherDto;
import com.backend.folio.model.Author;
import com.backend.folio.model.Book;
import com.backend.folio.model.Genre;
import com.backend.folio.model.Publisher;
import org.mapstruct.BeanMapping;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

/**
 * MapStruct mapper between catalog entities and API DTOs.
 */
@Mapper(componentModel = "spring")
public interface BookMapper {

    AuthorDto toAuthorDto(Author author);

    GenreDto toGenreDto(Genre genre);

    PublisherDto toPublisherDto(Publisher publisher);

    @BeanMapping(ignoreByDefault = false)
    @Mapping(target = "coverImageUrl", ignore = true)
    @Mapping(target = "avgRating", ignore = true)
    @Mapping(target = "reviewCount", ignore = true)
    @Mapping(target = "availableCopies", ignore = true)
    @Mapping(
            target = "publishedYear",
            expression = "java(book.getPublishedDate() == null ? null : Integer.valueOf(book.getPublishedDate().getYear()))"
    )
    BookSummaryDto toSummaryDto(Book book);

    @BeanMapping(ignoreByDefault = false)
    @Mapping(target = "coverImageUrl", ignore = true)
    @Mapping(target = "avgRating", ignore = true)
    @Mapping(target = "reviewCount", ignore = true)
    @Mapping(target = "availableCopies", ignore = true)
    @Mapping(target = "totalCopies", ignore = true)
    @Mapping(source = "isbn13", target = "isbn")
    @Mapping(
            target = "publishedYear",
            expression = "java(book.getPublishedDate() == null ? null : Integer.valueOf(book.getPublishedDate().getYear()))"
    )
    BookDetailDto toDetailDto(Book book);

    /**
     * Rebuilds a summary DTO with storage and aggregate fields filled in after mapping.
     */
    default BookSummaryDto withComputedSummary(
            BookSummaryDto dto,
            String coverImageUrl,
            double avgRating,
            long reviewCount,
            int availableCopies
    ) {
        return new BookSummaryDto(
                dto.id(),
                dto.title(),
                dto.subtitle(),
                dto.authors(),
                dto.genres(),
                avgRating,
                reviewCount,
                availableCopies,
                coverImageUrl,
                dto.publishedYear(),
                dto.language());
    }

    /**
     * Rebuilds a detail DTO with storage and aggregate fields filled in after mapping.
     */
    default BookDetailDto withComputedDetail(
            BookDetailDto dto,
            String coverImageUrl,
            double avgRating,
            long reviewCount,
            int availableCopies,
            int totalCopies
    ) {
        return new BookDetailDto(
                dto.id(),
                dto.isbn(),
                dto.title(),
                dto.subtitle(),
                dto.description(),
                dto.publishedYear(),
                dto.pageCount(),
                dto.language(),
                dto.authors(),
                dto.genres(),
                dto.publisher(),
                avgRating,
                reviewCount,
                availableCopies,
                totalCopies,
                coverImageUrl,
                dto.createdAt(),
                dto.updatedAt());
    }
}
