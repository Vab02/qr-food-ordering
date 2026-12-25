package com.restaurant.qrorder.repository;

import com.restaurant.qrorder.entity.RestaurantTable;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RestaurantTableRepository extends JpaRepository<RestaurantTable, Long> {

    Optional<RestaurantTable> findByQrToken(String qrToken);

    boolean existsByTableNumber(Integer tableNumber);

    boolean existsByQrToken(String qrToken);

    List<RestaurantTable> findAllByOrderByTableNumberAsc();
}
