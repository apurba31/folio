package com.backend.folio.mapper;

import com.backend.folio.dto.ReviewAuthorRef;
import com.backend.folio.dto.ReviewDto;
import com.backend.folio.model.MemberProfile;
import com.backend.folio.model.Review;
import org.mapstruct.Context;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

/**
 * MapStruct mapper for review API DTOs.
 */
@Mapper(componentModel = "spring")
public interface ReviewMapper {

    /**
     * Maps a review and member profile into a {@link ReviewDto}.
     *
     * @param review persisted review
     * @param profile reviewer profile (may be a synthetic fallback when missing)
     * @return API DTO
     */
    @Mapping(target = "bookId", source = "book.id")
    @Mapping(target = "body", source = "content")
    @Mapping(
            target = "author",
            expression =
                    "java(toAuthorRef(profile))")
    @Mapping(
            target = "isFlagged",
            expression =
                    "java(review.getStatus() == com.backend.folio.model.enums.ReviewStatus.FLAGGED)")
    ReviewDto toDto(Review review, @Context MemberProfile profile);

    /**
     * Maps profile fields into a small author reference.
     *
     * @param profile member profile
     * @return author ref
     */
    ReviewAuthorRef toAuthorRef(MemberProfile profile);
}
