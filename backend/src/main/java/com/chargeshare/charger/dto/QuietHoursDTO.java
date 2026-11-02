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
public class QuietHoursDTO {
    @JsonAlias({"dayOfWeek", "day"})
    private Integer dayOfWeek;

    @JsonAlias({"quietStart", "startTime"})
    private String quietStart;

    @JsonAlias({"quietEnd", "endTime"})
    private String quietEnd;

    private String reason;
}

