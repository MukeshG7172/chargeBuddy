package com.chargeshare.user.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
public class ApiResponse<T> {
    private boolean success;
    private String message;
    private T data;
    private PaginationMeta pagination;
    private Map<String, Object> meta;
    @Builder.Default
    private LocalDateTime timestamp = LocalDateTime.now();

    public static <T> ApiResponse<T> ok(T data, String message) {
        return ApiResponse.<T>builder()
                .success(true)
                .message(message)
                .data(data)
                .build();
    }

    public static <T> ApiResponse<T> ok(T data) {
        return ok(data, "Success");
    }

    public static <T> ApiResponse<T> paginated(T data, PaginationMeta pagination, Map<String, Object> meta) {
        return ApiResponse.<T>builder()
                .success(true)
                .message("Success")
                .data(data)
                .pagination(pagination)
                .meta(meta)
                .build();
    }

    public static <T> ApiResponse<T> paginated(T data, PaginationMeta pagination) {
        return paginated(data, pagination, null);
    }

    public static <T> ApiResponse<T> success(String message, T data) {
        return ok(data, message);
    }

    public static <T> ApiResponse<T> success(T data) {
        return ok(data, "Success");
    }

    public static <T> ApiResponse<T> error(String message) {
        return ApiResponse.<T>builder()
                .success(false)
                .message(message)
                .build();
    }
}
