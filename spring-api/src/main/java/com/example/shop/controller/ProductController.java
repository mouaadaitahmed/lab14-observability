package com.example.shop.controller;

import com.example.shop.dto.ProductDto;
import com.example.shop.observability.ProductMetrics;
import com.example.shop.service.ProductService;
import jakarta.validation.Valid;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;
import java.util.Set;

@Tag(name = "Produits", description = "Gestion des produits")
@SecurityRequirement(name = "bearerAuth")
@RestController
@RequestMapping("/api/products")
@RequiredArgsConstructor
public class ProductController {

    private static final Set<String> SORTABLE_FIELDS = Set.of("id", "name", "price", "stock");

    private final ProductService productService;
    private final ProductMetrics productMetrics;

    @Operation(summary = "Lister avec pagination (page commence à 1, page=0 accepté pour la première page ; per_page par défaut 20, alias size et limit)")
    @GetMapping
    @PreAuthorize("@benchmarkMode.enabled or hasAnyRole('USER','MANAGER','ADMIN')")
    public Page<ProductDto> list(@RequestParam(defaultValue = "1") int page,
                                 @RequestParam(name = "per_page", required = false) Integer perPage,
                                 @RequestParam(required = false) Integer size,
                                 @RequestParam(required = false) Integer limit,
                                 @RequestParam(defaultValue = "id") String sort) {
        int pageSize = perPage != null ? perPage : (size != null ? size : (limit != null ? limit : 20));
        pageSize = Math.max(1, Math.min(100, pageSize));
        int pageIndex = page <= 1 ? 0 : page - 1;
        Pageable pageable = PageRequest.of(pageIndex, pageSize, parseSort(sort));
        return productMetrics.record("list", () -> productService.findAll(pageable));
    }

    private Sort parseSort(String sort) {
        String field = sort == null ? "id" : sort.trim();
        Sort.Direction direction = Sort.Direction.ASC;
        if (field.startsWith("-")) {
            direction = Sort.Direction.DESC;
            field = field.substring(1);
        } else if (field.contains(",")) {
            String[] parts = field.split(",", 2);
            field = parts[0].trim();
            if ("desc".equalsIgnoreCase(parts[1].trim())) {
                direction = Sort.Direction.DESC;
            }
        }
        if (!SORTABLE_FIELDS.contains(field)) {
            field = "id";
            direction = Sort.Direction.ASC;
        }
        return Sort.by(direction, field);
    }

    @Operation(summary = "Rechercher par mot-clé")
    @GetMapping("/search")
    @PreAuthorize("@benchmarkMode.enabled or hasAnyRole('USER','MANAGER','ADMIN')")
    public ResponseEntity<List<ProductDto>> search(@RequestParam String keyword) {
        return ResponseEntity.ok(productService.search(keyword));
    }

    @Operation(summary = "Consulter un élément par identifiant")
    @GetMapping("/{id}")
    @PreAuthorize("@benchmarkMode.enabled or hasAnyRole('USER','MANAGER','ADMIN')")
    public ResponseEntity<ProductDto> get(@PathVariable Long id) {
        return productMetrics.record("get", () -> ResponseEntity.ok(productService.getById(id)));
    }

    @Operation(summary = "Créer un élément")
    @PostMapping
    @PreAuthorize("@benchmarkMode.enabled or hasAnyRole('MANAGER','ADMIN')")
    public ResponseEntity<ProductDto> create(@Valid @RequestBody ProductDto dto) {
        return productMetrics.record("create", () -> new ResponseEntity<>(productService.create(dto), HttpStatus.CREATED));
    }

    @Operation(summary = "Mettre à jour un élément")
    @PutMapping("/{id}")
    @PreAuthorize("@benchmarkMode.enabled or hasRole('ADMIN')")
    public ResponseEntity<ProductDto> update(@PathVariable Long id, @Valid @RequestBody ProductDto dto) {
        return productMetrics.record("update", () -> ResponseEntity.ok(productService.update(id, dto)));
    }

    @Operation(summary = "Supprimer un élément")
    @DeleteMapping("/{id}")
    @PreAuthorize("@benchmarkMode.enabled or hasRole('ADMIN')")
    public ResponseEntity<Map<String, Object>> delete(@PathVariable Long id) {
        productMetrics.record("delete", () -> productService.delete(id));
        return ResponseEntity.ok(Map.of("success", true, "message", "Produit supprimé avec succès"));
    }
}
