package com.restaurant.qrorder.service;

import com.restaurant.qrorder.dto.FoodItemRequest;
import com.restaurant.qrorder.dto.FoodItemResponse;
import com.restaurant.qrorder.entity.FoodItem;
import com.restaurant.qrorder.exception.BadRequestException;
import com.restaurant.qrorder.exception.ResourceNotFoundException;
import com.restaurant.qrorder.repository.FoodItemRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class MenuService {

    private final FoodItemRepository foodItemRepository;

    public MenuService(FoodItemRepository foodItemRepository) {
        this.foodItemRepository = foodItemRepository;
    }

    // For customers: only show items currently available
    @Transactional(readOnly = true)
    public List<FoodItemResponse> getAvailableMenu() {
        return foodItemRepository.findByAvailableTrueOrderByCategoryAscNameAsc()
                .stream()
                .map(FoodItemResponse::from)
                .toList();
    }

    // For admin: show all items including unavailable ones
    @Transactional(readOnly = true)
    public List<FoodItemResponse> getAllMenuItems() {
        return foodItemRepository.findAllByOrderByCategoryAscNameAsc()
                .stream()
                .map(FoodItemResponse::from)
                .toList();
    }

    @Transactional
    public FoodItemResponse createItem(FoodItemRequest request) {
        String imageUrl = cleanOptionalUrl(request.imageUrl());
        boolean available = request.available() == null || request.available();

        FoodItem item = new FoodItem(
                request.name().trim(),
                cleanOptionalText(request.description()),
                request.category().trim(),
                request.price(),
                available,
                imageUrl
        );

        return FoodItemResponse.from(foodItemRepository.save(item));
    }

    @Transactional
    public FoodItemResponse updateItem(Long id, FoodItemRequest request) {
        FoodItem item = findByIdOrThrow(id);
        item.setName(request.name().trim());
        item.setDescription(cleanOptionalText(request.description()));
        item.setCategory(request.category().trim());
        item.setPrice(request.price());
        if (request.available() != null) {
            item.setAvailable(request.available());
        }
        item.setImageUrl(cleanOptionalUrl(request.imageUrl()));

        return FoodItemResponse.from(foodItemRepository.save(item));
    }

    @Transactional
    public FoodItemResponse updateAvailability(Long id, boolean available) {
        FoodItem item = findByIdOrThrow(id);
        item.setAvailable(available);
        return FoodItemResponse.from(foodItemRepository.save(item));
    }

    @Transactional
    public void deleteItem(Long id) {
        FoodItem item = findByIdOrThrow(id);
        foodItemRepository.delete(item);
    }

    private FoodItem findByIdOrThrow(Long id) {
        return foodItemRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Food item not found with id: " + id));
    }

    private String cleanOptionalText(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }

    private String cleanOptionalUrl(String value) {
        String cleaned = cleanOptionalText(value);
        if (cleaned == null) {
            return null;
        }
        if (!cleaned.startsWith("http://") && !cleaned.startsWith("https://") && !cleaned.startsWith("/")) {
            throw new BadRequestException("Image URL must start with http://, https://, or /");
        }
        return cleaned;
    }
}
