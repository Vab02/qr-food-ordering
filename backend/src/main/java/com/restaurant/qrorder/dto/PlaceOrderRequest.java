package com.restaurant.qrorder.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

public record PlaceOrderRequest(
        @NotBlank(message = "QR token is required")
        String qrToken,

        @Size(max = 500, message = "Notes must be at most 500 characters")
        String notes,

        @NotEmpty(message = "Order must contain at least one item")
        @Size(max = 50, message = "Order cannot contain more than 50 item lines")
        List<@Valid @NotNull(message = "Order item cannot be null") OrderItemRequest> items
) {
}
