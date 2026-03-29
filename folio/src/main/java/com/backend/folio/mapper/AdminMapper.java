package com.backend.folio.mapper;

import com.backend.folio.dto.LibraryCopyDto;
import com.backend.folio.model.LibraryCopy;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

/**
 * MapStruct mapper for admin circulation DTOs.
 */
@Mapper(componentModel = "spring")
public interface AdminMapper {

    @Mapping(source = "book.id", target = "bookId")
    LibraryCopyDto toLibraryCopyDto(LibraryCopy copy);
}
