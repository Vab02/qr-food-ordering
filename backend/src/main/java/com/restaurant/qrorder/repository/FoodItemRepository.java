package com.restaurant.qrorder.repository;

import com.restaurant.qrorder.entity.FoodItem;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FoodItemRepository extends JpaRepository<FoodItem, Long> {

    List<FoodItem> findByAvailableTrueOrderByCategoryAscNameAsc();

    List<FoodItem> findAllByOrderByCategoryAscNameAsc();
}
