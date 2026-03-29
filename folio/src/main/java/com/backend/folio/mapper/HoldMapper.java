package com.backend.folio.mapper;

import com.backend.folio.dto.HoldBookRef;
import com.backend.folio.dto.HoldDto;
import com.backend.folio.model.Hold;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

/**
 * MapStruct mapper for hold API DTOs.
 */
@Mapper(componentModel = "spring")
public interface HoldMapper {

    /**
     * Builds a response DTO; cover URL and queue rank are supplied by the service layer.
     *
     * @param hold persisted hold
     * @param bookRef book ref with presigned cover
     * @param queuePosition 1-based FIFO position among active holds for the book
     * @return API DTO
     */
    @Mapping(target = "id", source = "hold.id")
    @Mapping(target = "status", source = "hold.status")
    @Mapping(target = "placedAt", source = "hold.createdAt")
    @Mapping(target = "expiresAt", source = "hold.expiresAt")
    @Mapping(target = "book", source = "bookRef")
    @Mapping(target = "queuePosition", source = "queuePosition")
    HoldDto toDto(Hold hold, HoldBookRef bookRef, int queuePosition);
}
