package com.restaurant.qrorder.dto;

import jakarta.validation.constraints.NotNull;

public record AvailabilityRequest(
        @NotNull(message = "available must be true or false")
        Boolean available
) {
}
