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
public class QuietHoursDTO {
    @JsonAlias({"dayOfWeek", "day", "dayNumber"})
    private Integer dayOfWeek;

    @JsonAlias({"quietStart", "startTime", "start"})
    private String quietStart;

    @JsonAlias({"quietEnd", "endTime", "end"})
    private String quietEnd;

    private String reason;

    @JsonSetter("dayOfWeek")
    public void setDayOfWeekFlex(Object val) {
        this.dayOfWeek = AvailabilitySlotDTO.parseDay(val);
    }

    @JsonSetter("day")
    public void setDayFlex(Object val) {
        this.dayOfWeek = AvailabilitySlotDTO.parseDay(val);
    }
}

