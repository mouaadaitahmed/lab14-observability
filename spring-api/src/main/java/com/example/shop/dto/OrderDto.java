package com.example.shop.dto;

import java.time.LocalDateTime;
import java.util.List;

public record OrderDto(
        Long id,
        String username,
        LocalDateTime orderDate,
        List<OrderItemDto> items
) {
}
