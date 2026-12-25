package com.restaurant.qrorder.dto;

import java.time.LocalDateTime;

public record TableResponse(
        Long id,
        Integer tableNumber,
        String qrToken,
        String qrUrl,
        String qrDownloadUrl,
        LocalDateTime createdAt
) {
}
