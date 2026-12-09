package com.chargeshare.storage.service;

import com.chargeshare.exception.ApiException;
import com.chargeshare.storage.dto.CloudinaryUploadResult;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockMultipartFile;

import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.Map;
import java.util.TreeMap;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CloudinaryStorageServiceUnitTest {

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Mock
    private HttpClient httpClient;

    @Mock
    private HttpResponse<String> httpResponse;

    @Test
    void detectsPlaceholderValuesAsUnconfigured() {
        CloudinaryStorageService svc = new CloudinaryStorageService(
                objectMapper, httpClient,
                "your_cloudinary_cloud_name", "your_cloudinary_api_key", "your_cloudinary_api_secret",
                "", "chargebuddy/kyc"
        );
        assertFalse(svc.isConfigured());

        MockMultipartFile file = new MockMultipartFile(
                "file", "eb_bill.png", "image/png", new byte[]{1, 2, 3, 4}
        );
        ApiException ex = assertThrows(ApiException.class,
                () -> svc.uploadKycDocument(file, "host-1", "eb_utility_bill"));
        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, ex.getStatus());
    }

    @Test
    void parsesCloudinaryUrlFallbackWhenSeparateVarsAreBlank() {
        CloudinaryStorageService svc = new CloudinaryStorageService(
                objectMapper, httpClient,
                "", "", "",
                "cloudinary://123456789:secret_xyz@demo-cloud", "chargebuddy/kyc"
        );
        assertTrue(svc.isConfigured());
    }

    @Test
    void rejectsOversizedOrUnsupportedFiles() {
        CloudinaryStorageService svc = new CloudinaryStorageService(
                objectMapper, httpClient,
                "demo-cloud", "12345", "secret_xyz",
                "", "chargebuddy/kyc"
        );

        MockMultipartFile invalidType = new MockMultipartFile(
                "file", "script.exe", "application/octet-stream", new byte[]{1, 2, 3}
        );
        ApiException ex1 = assertThrows(ApiException.class,
                () -> svc.uploadKycDocument(invalidType, "host-1", "government_id"));
        assertEquals(HttpStatus.BAD_REQUEST, ex1.getStatus());

        byte[] largeBytes = new byte[5 * 1024 * 1024 + 10];
        MockMultipartFile tooBig = new MockMultipartFile(
                "file", "id.jpg", "image/jpeg", largeBytes
        );
        ApiException ex2 = assertThrows(ApiException.class,
                () -> svc.uploadKycDocument(tooBig, "host-1", "government_id"));
        assertEquals(HttpStatus.BAD_REQUEST, ex2.getStatus());
    }

    @Test
    void computesExpectedSha1Signature() {
        Map<String, String> params = new TreeMap<>();
        params.put("folder", "chargebuddy/kyc/host-1");
        params.put("public_id", "government_id_1");
        params.put("timestamp", "1700000000");

        String sig = CloudinaryStorageService.signParams(params, "my_secret");
        assertEquals(40, sig.length());
        assertTrue(sig.matches("^[0-9a-f]{40}$"));
    }

    @Test
    @SuppressWarnings("unchecked")
    void uploadsValidImageAndParsesCloudinaryResponse() throws Exception {
        CloudinaryStorageService svc = new CloudinaryStorageService(
                objectMapper, httpClient,
                "demo-cloud", "12345", "secret_xyz",
                "", "chargebuddy/kyc"
        );

        when(httpResponse.statusCode()).thenReturn(200);
        when(httpResponse.body()).thenReturn("""
                {
                  "public_id": "chargebuddy/kyc/host-1/eb_utility_bill_123",
                  "format": "png",
                  "resource_type": "image",
                  "bytes": 4096,
                  "url": "http://res.cloudinary.com/demo-cloud/image/upload/v1/chargebuddy/kyc/host-1/eb_utility_bill_123.png",
                  "secure_url": "https://res.cloudinary.com/demo-cloud/image/upload/v1/chargebuddy/kyc/host-1/eb_utility_bill_123.png"
                }
                """);
        when(httpClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class)))
                .thenReturn(httpResponse);

        MockMultipartFile file = new MockMultipartFile(
                "file", "tneb_bill.png", "image/png", new byte[]{10, 20, 30, 40}
        );

        CloudinaryUploadResult result = svc.uploadKycDocument(file, "host-1", "eb_utility_bill");

        ArgumentCaptor<HttpRequest> reqCaptor = ArgumentCaptor.forClass(HttpRequest.class);
        verify(httpClient).send(reqCaptor.capture(), any());
        assertEquals("https://api.cloudinary.com/v1_1/demo-cloud/auto/upload", reqCaptor.getValue().uri().toString());
        assertEquals("https://res.cloudinary.com/demo-cloud/image/upload/v1/chargebuddy/kyc/host-1/eb_utility_bill_123.png", result.getSecureUrl());
        assertEquals("chargebuddy/kyc/host-1/eb_utility_bill_123", result.getPublicId());
        assertEquals("png", result.getFormat());
        assertEquals("tneb_bill.png", result.getOriginalFilename());
    }
}
