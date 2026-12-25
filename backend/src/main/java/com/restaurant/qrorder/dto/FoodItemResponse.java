package com.restaurant.qrorder.dto;

import com.restaurant.qrorder.entity.FoodItem;
import java.math.BigDecimal;

public record FoodItemResponse(
        Long id,
        String name,
        String description,
        String category,
        BigDecimal price,
        boolean available,
        String imageUrl
) {
    public static FoodItemResponse from(FoodItem item) {
        return new FoodItemResponse(
                item.getId(),
                item.getName(),
                item.getDescription(),
                item.getCategory(),
                item.getPrice(),
                item.isAvailable(),
                item.getImageUrl()
        );
    }
}
