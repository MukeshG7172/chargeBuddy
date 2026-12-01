package com.chargeshare.user.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PaginationMeta {
    private int currentPage;
    private int limit;
    private long totalRecords;
    private int totalPages;
    private boolean hasNextPage;
    private boolean hasPrevPage;

    public static PaginationMeta of(int requestedPage, int limit, long totalRecords) {
        int safeLimit = Math.max(1, limit);
        int totalPages = totalRecords == 0 ? 0 : (int) Math.ceil((double) totalRecords / safeLimit);
        int currentPage = totalPages == 0 ? 1 : Math.min(Math.max(1, requestedPage), totalPages);
        return PaginationMeta.builder()
                .currentPage(currentPage)
                .limit(safeLimit)
                .totalRecords(totalRecords)
                .totalPages(totalPages)
                .hasNextPage(totalPages > 0 && currentPage < totalPages)
                .hasPrevPage(totalPages > 0 && currentPage > 1)
                .build();
    }
}
