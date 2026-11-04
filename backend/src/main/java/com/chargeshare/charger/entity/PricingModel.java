package com.chargeshare.charger.entity;

import com.fasterxml.jackson.annotation.JsonCreator;

public enum PricingModel {
    PER_KWH,
    PER_HOUR;

    @JsonCreator
    public static PricingModel fromString(String value) {
        if (value == null || value.isBlank()) return PER_KWH;
        String normalized = value.trim().toUpperCase().replace(" ", "_").replace("-", "_");
        if (normalized.contains("HOUR")) return PER_HOUR;
        if (normalized.contains("KWH")) return PER_KWH;
        for (PricingModel pm : values()) {
            if (pm.name().equalsIgnoreCase(normalized)) return pm;
        }
        return PER_KWH;
    }
}

