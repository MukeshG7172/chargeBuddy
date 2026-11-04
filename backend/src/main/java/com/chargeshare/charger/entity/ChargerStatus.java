package com.chargeshare.charger.entity;

import com.fasterxml.jackson.annotation.JsonCreator;

public enum ChargerStatus {
    AVAILABLE,
    BUSY,
    OFFLINE,
    MAINTENANCE;

    @JsonCreator
    public static ChargerStatus fromString(String value) {
        if (value == null || value.isBlank()) return AVAILABLE;
        String val = value.trim().toUpperCase();
        if (val.equals("ACTIVE") || val.equals("ONLINE") || val.equals("AVAILABLE")) return AVAILABLE;
        if (val.equals("PAUSED") || val.equals("OFFLINE") || val.equals("INACTIVE")) return OFFLINE;
        if (val.equals("BUSY") || val.equals("CHARGING")) return BUSY;
        if (val.equals("MAINTENANCE")) return MAINTENANCE;
        for (ChargerStatus s : values()) {
            if (s.name().equalsIgnoreCase(val)) return s;
        }
        return AVAILABLE;
    }
}

