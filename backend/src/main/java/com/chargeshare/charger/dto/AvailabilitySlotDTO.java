package com.chargeshare.charger.dto;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonSetter;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AvailabilitySlotDTO {
    @JsonAlias({"dayOfWeek", "day", "dayNumber"})
    private Integer dayOfWeek;

    @JsonAlias({"startTime", "start", "operatingStart"})
    private String startTime;

    @JsonAlias({"endTime", "end", "operatingEnd"})
    private String endTime;

    @JsonSetter("dayOfWeek")
    public void setDayOfWeekFlex(Object val) {
        this.dayOfWeek = parseDay(val);
    }

    @JsonSetter("day")
    public void setDayFlex(Object val) {
        this.dayOfWeek = parseDay(val);
    }

    public static Integer parseDay(Object val) {
        if (val == null) return 1;
        if (val instanceof Number n) return n.intValue();
        String str = val.toString().trim().toUpperCase();
        if (str.startsWith("MON")) return 1;
        if (str.startsWith("TUE")) return 2;
        if (str.startsWith("WED")) return 3;
        if (str.startsWith("THU")) return 4;
        if (str.startsWith("FRI")) return 5;
        if (str.startsWith("SAT")) return 6;
        if (str.startsWith("SUN")) return 7;
        try {
            return Integer.parseInt(str);
        } catch (NumberFormatException e) {
            return 1;
        }
    }
}

