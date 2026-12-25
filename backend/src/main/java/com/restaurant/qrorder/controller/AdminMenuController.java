package com.restaurant.qrorder.controller;

import com.restaurant.qrorder.dto.AvailabilityRequest;
import com.restaurant.qrorder.dto.FoodItemRequest;
import com.restaurant.qrorder.dto.FoodItemResponse;
import com.restaurant.qrorder.service.MenuService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/menu")
public class AdminMenuController {

    private final MenuService menuService;

    public AdminMenuController(MenuService menuService) {
        this.menuService = menuService;
    }

    @GetMapping
    public List<FoodItemResponse> getAllMenuItems() {
        return menuService.getAllMenuItems();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public FoodItemResponse createItem(@Valid @RequestBody FoodItemRequest request) {
        return menuService.createItem(request);
    }

    @PutMapping("/{id}")
    public FoodItemResponse updateItem(@PathVariable Long id, @Valid @RequestBody FoodItemRequest request) {
        return menuService.updateItem(id, request);
    }

    @PatchMapping("/{id}/availability")
    public FoodItemResponse updateAvailability(
            @PathVariable Long id,
            @Valid @RequestBody AvailabilityRequest request) {
        return menuService.updateAvailability(id, request.available());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteItem(@PathVariable Long id) {
        menuService.deleteItem(id);
    }
}
