package com.chargeshare.user.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LoginRequest {

    @NotBlank(message = "Email is required")
    @Email(message = "Invalid email format")
    private String email;

    // Password for standard login
    private String password;

    // Alternative 6-digit login PIN (supported by Charge Buddy demo UI)
    private String loginPin;

    // Optional expected portal role for strict role-guarded sign-in
    private String expectedRole;
}

