package com.chargeshare.charger.dto;

import com.fasterxml.jackson.annotation.JsonAlias;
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
    @JsonAlias({"dayOfWeek", "day"})
    private Integer dayOfWeek;

    @JsonAlias({"startTime", "start"})
    private String startTime;

    @JsonAlias({"endTime", "end"})
    private String endTime;
}

