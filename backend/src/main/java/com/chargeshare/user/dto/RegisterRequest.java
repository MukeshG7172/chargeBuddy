package com.chargeshare.user.dto;

import com.chargeshare.user.entity.Role;
import com.chargeshare.vehicle.entity.ConnectorType;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RegisterRequest {

    @NotBlank(message = "Email is required")
    @Email(message = "Invalid email format")
    private String email;

    @Size(min = 6, message = "Password must be at least 6 characters")
    private String password;

    @NotBlank(message = "Full name is required")
    private String fullName;

    @Pattern(regexp = "^$|^[6-9]\\d{9}$", message = "Mobile number must be a valid 10-digit number")
    private String phoneNumber;

    @NotNull(message = "User role is required (DRIVER, HOST, FLEET_DISPATCHER)")
    private Role role;

    private String loginPin; // Optional quick PIN e.g. "482917"

    // Optional Vehicle registration for DRIVER role
    private String vehicleMakeModel;
    private String vehicleRegNumber;
    private ConnectorType vehicleConnectorType;
    private Double batteryCapacityKwh;
    private Double maxChargingRateKw;
}

