package com.chargeshare.vehicle.entity;

import com.fasterxml.jackson.annotation.JsonCreator;

public enum ConnectorType {
    TYPE_2,
    CCS_2,
    CHADEMO,
    BHARAT_AC001,
    THREE_PIN;

    @JsonCreator
    public static ConnectorType fromString(String value) {
        if (value == null || value.isBlank()) return TYPE_2;
        String normalized = value.trim().toUpperCase()
                .replace(" ", "_")
                .replace("-", "_");
        if (normalized.contains("CCS2") || normalized.contains("CCS_2")) return CCS_2;
        if (normalized.contains("TYPE2") || normalized.contains("TYPE_2")) return TYPE_2;
        if (normalized.contains("CHADEMO")) return CHADEMO;
        if (normalized.contains("BHARAT") || normalized.contains("AC001")) return BHARAT_AC001;
        if (normalized.contains("3_PIN") || normalized.contains("THREE_PIN") || normalized.contains("15A")) return THREE_PIN;
        for (ConnectorType ct : values()) {
            if (ct.name().equalsIgnoreCase(normalized)) return ct;
        }
        return TYPE_2;
    }
}

