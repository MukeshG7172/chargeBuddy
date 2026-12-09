package com.chargeshare.storage.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CloudinaryUploadResult {
    private String url;
    private String secureUrl;
    private String publicId;
    private String format;
    private String resourceType;
    private Long bytes;
    private String originalFilename;
}
