package com.chargeshare.user.service;

import com.chargeshare.admin.entity.HostVerification;
import com.chargeshare.admin.repository.HostVerificationRepository;
import com.chargeshare.charger.repository.ChargerRepository;
import com.chargeshare.exception.ApiException;
import com.chargeshare.security.UserPrincipal;
import com.chargeshare.storage.dto.CloudinaryUploadResult;
import com.chargeshare.storage.service.CloudinaryStorageService;
import com.chargeshare.user.entity.Role;
import com.chargeshare.user.entity.User;
import com.chargeshare.user.repository.UserRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class HostVerificationServiceUnitTest {

    @Mock private HostVerificationRepository hostVerificationRepository;
    @Mock private UserRepository userRepository;
    @Mock private ChargerRepository chargerRepository;
    @Mock private CloudinaryStorageService cloudinaryStorageService;

    private final ObjectMapper objectMapper = new ObjectMapper();
    private HostVerificationService hostVerificationService;
    private User hostUser;
    private UserPrincipal hostPrincipal;

    @BeforeEach
    void setUp() {
        hostVerificationService = new HostVerificationService(
                hostVerificationRepository, userRepository, chargerRepository, objectMapper, cloudinaryStorageService
        );
        hostUser = User.builder()
                .id("host-12345678")
                .email("host@chargebuddy.in")
                .fullName("Senthil Murugan")
                .phoneNumber("9876543210")
                .role(Role.HOST)
                .isVerified(false)
                .build();
        hostPrincipal = UserPrincipal.builder()
                .id("host-12345678")
                .email("host@chargebuddy.in")
                .fullName("Senthil Murugan")
                .role(Role.HOST)
                .build();
    }

    @Test
    void getMyVerificationIncludesCloudinaryConfiguredFlag() {
        when(userRepository.findById("host-12345678")).thenReturn(Optional.of(hostUser));
        when(hostVerificationRepository.findByUserId("host-12345678")).thenReturn(Optional.empty());
        when(chargerRepository.findByHostId("host-12345678")).thenReturn(List.of());
        when(cloudinaryStorageService.isConfigured()).thenReturn(true);

        Map<String, Object> res = hostVerificationService.getMyVerification(hostPrincipal);

        assertEquals("NOT_SUBMITTED", res.get("status"));
        assertEquals(false, res.get("hasSubmission"));
        assertEquals(true, res.get("cloudinaryConfigured"));
    }

    @Test
    void uploadDocumentDelegatesNormalizedKeyToCloudinary() {
        when(userRepository.findById("host-12345678")).thenReturn(Optional.of(hostUser));
        MockMultipartFile file = new MockMultipartFile("file", "aadhaar.jpg", "image/jpeg", new byte[]{1, 2, 3});
        CloudinaryUploadResult expected = CloudinaryUploadResult.builder()
                .secureUrl("https://res.cloudinary.com/demo/image/upload/v1/aadhaar.jpg")
                .publicId("chargebuddy/kyc/host-12345678/government_id_1")
                .build();
        when(cloudinaryStorageService.uploadKycDocument(file, "host-12345678", "government_id"))
                .thenReturn(expected);

        CloudinaryUploadResult actual = hostVerificationService.uploadDocument(hostPrincipal, file, "GOVERNMENT_ID");

        assertEquals(expected.getSecureUrl(), actual.getSecureUrl());
        verify(cloudinaryStorageService).uploadKycDocument(file, "host-12345678", "government_id");
    }

    @Test
    @SuppressWarnings("unchecked")
    void submitVerificationAcceptsCloudinaryFileUrlsWithoutBase64DataUrl() {
        when(userRepository.findById("host-12345678")).thenReturn(Optional.of(hostUser));
        when(hostVerificationRepository.findByUserId("host-12345678")).thenReturn(Optional.empty());
        when(chargerRepository.findByHostId("host-12345678")).thenReturn(List.of());
        when(hostVerificationRepository.save(any(HostVerification.class))).thenAnswer(inv -> inv.getArgument(0));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));
        when(cloudinaryStorageService.isConfigured()).thenReturn(true);

        Map<String, Object> payload = Map.of(
                "fullName", "Senthil Murugan",
                "phoneNumber", "9876543210",
                "idType", "Aadhaar",
                "idNumber", "921458291048",
                "ebConsumerNo", "04-123-004-567",
                "address", "Plot 42, 2nd Avenue, Anna Nagar East, Chennai",
                "pincode", "600040",
                "documents", List.of(
                        Map.of(
                                "key", "GOVERNMENT_ID",
                                "label", "Government Photo ID",
                                "documentType", "Aadhaar",
                                "fileName", "aadhaar.jpg",
                                "mimeType", "image/jpeg",
                                "fileSize", 20480,
                                "fileUrl", "https://res.cloudinary.com/demo/image/upload/v1/aadhaar.jpg",
                                "publicId", "chargebuddy/kyc/host-12345678/government_id_1"
                        ),
                        Map.of(
                                "key", "EB_UTILITY_BILL",
                                "label", "Electricity Board (EB) Utility Bill",
                                "documentType", "EB Consumer Service Card / Bill",
                                "fileName", "eb_bill.png",
                                "mimeType", "image/png",
                                "fileSize", 30720,
                                "fileUrl", "https://res.cloudinary.com/demo/image/upload/v1/eb_bill.png",
                                "publicId", "chargebuddy/kyc/host-12345678/eb_utility_bill_1"
                        )
                )
        );

        Map<String, Object> result = hostVerificationService.submitVerification(hostPrincipal, payload);

        ArgumentCaptor<HostVerification> captor = ArgumentCaptor.forClass(HostVerification.class);
        verify(hostVerificationRepository).save(captor.capture());
        assertEquals("PENDING", captor.getValue().getStatus());
        assertEquals("•••• •••• 1048", captor.getValue().getMaskedIdNumber());
        assertTrue(captor.getValue().getDocumentsJson().contains("https://res.cloudinary.com/demo/image/upload/v1/aadhaar.jpg"));
        assertFalse(captor.getValue().getDocumentsJson().contains("dataUrl"));

        List<Map<String, Object>> docs = (List<Map<String, Object>>) result.get("documents");
        assertEquals(2, docs.size());
        assertEquals("https://res.cloudinary.com/demo/image/upload/v1/aadhaar.jpg", docs.get(0).get("fileUrl"));

        Map<String, Object> missingFilesPayload = Map.of(
                "fullName", "Senthil Murugan",
                "phoneNumber", "9876543210",
                "idType", "Aadhaar",
                "idNumber", "921458291048",
                "ebConsumerNo", "04-123-004-567",
                "address", "Plot 42, 2nd Avenue, Anna Nagar East, Chennai",
                "pincode", "600040",
                "documents", List.of()
        );
        assertThrows(ApiException.class, () -> hostVerificationService.submitVerification(hostPrincipal, missingFilesPayload));
    }
}
