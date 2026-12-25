package com.restaurant.qrorder.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record CreateTableRequest(
        @NotNull(message = "Table number is required")
        @Min(value = 1, message = "Table number must be at least 1")
        @Max(value = 999, message = "Table number must be at most 999")
        Integer tableNumber
) {
}
