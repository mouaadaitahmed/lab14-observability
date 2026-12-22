package com.example.shop.service;

import com.example.shop.dto.OrderDto;
import com.example.shop.dto.OrderItemDto;
import com.example.shop.entity.Order;
import com.example.shop.entity.OrderItem;
import com.example.shop.entity.Product;
import com.example.shop.entity.User;
import com.example.shop.repository.OrderItemRepository;
import com.example.shop.repository.OrderRepository;
import com.example.shop.repository.ProductRepository;
import com.example.shop.repository.UserRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class OrderService {

    private final OrderRepository orderRepo;
    private final OrderItemRepository orderItemRepo;
    private final ProductRepository productRepo;
    private final UserRepository userRepo;

    @Transactional
    public OrderDto createOrder(String username, List<Long> productIds) {
        User user = userRepo.findByUsername(username)
                .orElseThrow(() -> new EntityNotFoundException("User not found: " + username));

        Order order = new Order();
        order.setUser(user);
        order = orderRepo.save(order);

        Map<Long, Long> quantities = productIds.stream()
                .collect(Collectors.groupingBy(Function.identity(), LinkedHashMap::new, Collectors.counting()));

        for (Map.Entry<Long, Long> entry : quantities.entrySet()) {
            Product product = productRepo.findById(entry.getKey())
                    .orElseThrow(() -> new EntityNotFoundException("Product not found with id: " + entry.getKey()));
            OrderItem item = new OrderItem(null, product, entry.getValue().intValue(), order);
            order.getItems().add(orderItemRepo.save(item));
        }

        return toDto(order);
    }

    @Transactional(readOnly = true)
    public List<OrderDto> findAll() {
        return orderRepo.findAll().stream().map(this::toDto).toList();
    }

    @Transactional(readOnly = true)
    public List<OrderDto> findByUsername(String username) {
        return orderRepo.findByUserUsername(username).stream().map(this::toDto).toList();
    }

    @Transactional(readOnly = true)
    public OrderDto getById(Long id, String username, boolean canSeeAll) {
        Order order = findOrder(id);
        if (!canSeeAll && !order.getUser().getUsername().equals(username)) {
            throw new AccessDeniedException("Access denied");
        }
        return toDto(order);
    }

    @Transactional
    public void delete(Long id) {
        orderRepo.delete(findOrder(id));
    }

    private Order findOrder(Long id) {
        return orderRepo.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Order not found with id: " + id));
    }

    private OrderDto toDto(Order order) {
        String username = order.getUser() != null ? order.getUser().getUsername() : null;
        return new OrderDto(
                order.getId(),
                username,
                order.getOrderDate(),
                order.getItems()
                        .stream()
                        .map(i -> new OrderItemDto(i.getId(), i.getProduct().getId(), i.getQuantity()))
                        .toList()
        );
    }
}
