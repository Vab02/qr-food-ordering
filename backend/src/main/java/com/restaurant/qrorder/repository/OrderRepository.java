package com.restaurant.qrorder.repository;

import com.restaurant.qrorder.entity.Order;
import com.restaurant.qrorder.entity.OrderStatus;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OrderRepository extends JpaRepository<Order, Long> {

    Optional<Order> findByTrackingToken(String trackingToken);

    List<Order> findByStatusInOrderByCreatedAtAsc(List<OrderStatus> statuses);

    List<Order> findAllByOrderByCreatedAtDesc();
}
