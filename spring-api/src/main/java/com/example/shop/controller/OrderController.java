package com.example.shop.controller;

import com.example.shop.dto.OrderDto;
import com.example.shop.dto.OrderRequest;
import com.example.shop.service.OrderService;
import jakarta.validation.Valid;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@Tag(name = "Commandes", description = "Gestion des commandes")
@SecurityRequirement(name = "bearerAuth")
@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
public class OrderController {

    private final OrderService orderService;

    @Operation(summary = "Lister avec pagination")
    @GetMapping    @PreAuthorize("hasAnyRole('USER','MANAGER','ADMIN')")
    public List<OrderDto> list(@AuthenticationPrincipal UserDetails user) {
        if (canSeeAll(user)) {
            return orderService.findAll();
        }
        return orderService.findByUsername(user.getUsername());
    }

    @Operation(summary = "Consulter un élément par identifiant")
    @GetMapping("/{id}")    @PreAuthorize("hasAnyRole('USER','MANAGER','ADMIN')")
    public OrderDto get(@AuthenticationPrincipal UserDetails user, @PathVariable Long id) {
        return orderService.getById(id, user.getUsername(), canSeeAll(user));
    }

    @Operation(summary = "Créer un élément")
    @PostMapping    @PreAuthorize("hasRole('USER')")
    public ResponseEntity<OrderDto> create(@AuthenticationPrincipal UserDetails user, @Valid @RequestBody OrderRequest req) {
        OrderDto created = orderService.createOrder(user.getUsername(), req.getProductIds());
        return new ResponseEntity<>(created, HttpStatus.CREATED);
    }

    @Operation(summary = "Supprimer un élément")
    @DeleteMapping("/{id}")    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        orderService.delete(id);
        return ResponseEntity.noContent().build();
    }

    private boolean canSeeAll(UserDetails user) {
        return user.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN") || a.getAuthority().equals("ROLE_MANAGER"));
    }
}
