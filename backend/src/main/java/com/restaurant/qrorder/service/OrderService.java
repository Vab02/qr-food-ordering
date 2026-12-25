package com.restaurant.qrorder.service;

import com.restaurant.qrorder.dto.OrderItemRequest;
import com.restaurant.qrorder.dto.OrderResponse;
import com.restaurant.qrorder.dto.PlaceOrderRequest;
import com.restaurant.qrorder.entity.FoodItem;
import com.restaurant.qrorder.entity.Order;
import com.restaurant.qrorder.entity.OrderItem;
import com.restaurant.qrorder.entity.OrderStatus;
import com.restaurant.qrorder.entity.RestaurantTable;
import com.restaurant.qrorder.exception.BadRequestException;
import com.restaurant.qrorder.exception.ResourceNotFoundException;
import com.restaurant.qrorder.repository.FoodItemRepository;
import com.restaurant.qrorder.repository.OrderRepository;
import com.restaurant.qrorder.repository.RestaurantTableRepository;
import java.math.BigDecimal;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class OrderService {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();
    private static final int TOKEN_BYTES = 24;
    private static final int MAX_QUANTITY_PER_ITEM = 50;
    private static final List<OrderStatus> ACTIVE_STATUSES = List.of(OrderStatus.PLACED, OrderStatus.PREPARING);

    private final OrderRepository orderRepository;
    private final RestaurantTableRepository tableRepository;
    private final FoodItemRepository foodItemRepository;

    public OrderService(
            OrderRepository orderRepository,
            RestaurantTableRepository tableRepository,
            FoodItemRepository foodItemRepository) {
        this.orderRepository = orderRepository;
        this.tableRepository = tableRepository;
        this.foodItemRepository = foodItemRepository;
    }

    @Transactional
    public OrderResponse placeOrder(PlaceOrderRequest request) {
        RestaurantTable table = tableRepository.findByQrToken(request.qrToken().trim())
                .orElseThrow(() -> new ResourceNotFoundException("Invalid table QR code"));

        // Merge duplicate foodItemId entries cleanly
        Map<Long, Integer> quantitiesByItemId = new LinkedHashMap<>();
        for (OrderItemRequest itemRequest : request.items()) {
            long itemId = itemRequest.foodItemId();
            int updatedQuantity = quantitiesByItemId.getOrDefault(itemId, 0) + itemRequest.quantity();
            if (updatedQuantity > MAX_QUANTITY_PER_ITEM) {
                throw new BadRequestException("Maximum quantity per item is " + MAX_QUANTITY_PER_ITEM);
            }
            quantitiesByItemId.put(itemId, updatedQuantity);
        }

        String notes = (request.notes() == null || request.notes().isBlank()) ? null : request.notes().trim();
        Order order = new Order(table, generateTrackingToken(), notes);

        BigDecimal totalAmount = BigDecimal.ZERO;

        for (Map.Entry<Long, Integer> entry : quantitiesByItemId.entrySet()) {
            Long foodItemId = entry.getKey();
            Integer quantity = entry.getValue();

            FoodItem foodItem = foodItemRepository.findById(foodItemId)
                    .orElseThrow(() -> new ResourceNotFoundException("Food item not found with id: " + foodItemId));

            if (!foodItem.isAvailable()) {
                throw new BadRequestException("Item '" + foodItem.getName() + "' is currently unavailable");
            }

            // Snapshot item name and price from the database (never trust prices from the client)
            OrderItem orderItem = new OrderItem(
                    foodItem,
                    foodItem.getName(),
                    foodItem.getPrice(),
                    quantity
            );
            order.addItem(orderItem);
            totalAmount = totalAmount.add(orderItem.getLineTotal());
        }

        order.setTotalAmount(totalAmount);
        Order saved = orderRepository.save(order);
        return OrderResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public OrderResponse getOrderByTrackingToken(String trackingToken) {
        if (trackingToken == null || trackingToken.isBlank()) {
            throw new BadRequestException("Tracking token is required");
        }
        Order order = orderRepository.findByTrackingToken(trackingToken.trim())
                .orElseThrow(() -> new ResourceNotFoundException("Order not found"));
        return OrderResponse.from(order);
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> getActiveOrders() {
        return orderRepository.findByStatusInOrderByCreatedAtAsc(ACTIVE_STATUSES)
                .stream()
                .map(OrderResponse::from)
                .toList();
    }

    @Transactional
    public OrderResponse updateOrderStatus(Long orderId, OrderStatus newStatus) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found with id: " + orderId));

        OrderStatus currentStatus = order.getStatus();
        if (!isValidTransition(currentStatus, newStatus)) {
            throw new BadRequestException(
                    "Cannot change order status from " + currentStatus + " to " + newStatus);
        }

        order.setStatus(newStatus);
        Order saved = orderRepository.save(order);
        return OrderResponse.from(saved);
    }

    private boolean isValidTransition(OrderStatus current, OrderStatus next) {
        if (current == OrderStatus.PLACED) {
            return next == OrderStatus.PREPARING
                    || next == OrderStatus.SERVED
                    || next == OrderStatus.CANCELLED;
        }
        if (current == OrderStatus.PREPARING) {
            return next == OrderStatus.SERVED || next == OrderStatus.CANCELLED;
        }
        return false;
    }

    private String generateTrackingToken() {
        byte[] bytes = new byte[TOKEN_BYTES];
        SECURE_RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}
