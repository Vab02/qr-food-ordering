package com.restaurant.qrorder.dto;

import com.restaurant.qrorder.entity.OrderStatus;
import jakarta.validation.constraints.NotNull;

public record UpdateOrderStatusRequest(
        @NotNull(message = "Status is required (PREPARING, SERVED, or CANCELLED)")
        OrderStatus status
) {
}
