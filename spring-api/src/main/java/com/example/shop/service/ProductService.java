package com.example.shop.service;

import com.example.shop.dto.ProductDto;
import com.example.shop.entity.Category;
import com.example.shop.entity.Product;
import com.example.shop.repository.CategoryRepository;
import com.example.shop.repository.ProductRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ProductService {

    private final ProductRepository productRepo;
    private final CategoryRepository categoryRepo;

    @Transactional
    public ProductDto create(ProductDto dto) {
        Category cat = findCategory(dto.categoryId());
        Product p = new Product(null, dto.name(), dto.description(), dto.price(),
                dto.stock() != null ? dto.stock() : 0, cat);
        Product saved = productRepo.save(p);
        return toDto(saved);
    }

    @Transactional(readOnly = true)
    public ProductDto getById(Long id) {
        return toDto(findProduct(id));
    }

    @Transactional(readOnly = true)
    public Page<ProductDto> findAll(Pageable pageable) {
        return productRepo.findAll(pageable).map(this::toDto);
    }

    @Transactional(readOnly = true)
    public List<ProductDto> search(String keyword) {
        return productRepo.findByNameContainingIgnoreCase(keyword)
                .stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional
    public ProductDto update(Long id, ProductDto dto) {
        Product p = findProduct(id);
        p.setName(dto.name());
        p.setDescription(dto.description());
        p.setPrice(dto.price());
        p.setStock(dto.stock() != null ? dto.stock() : (p.getStock() != null ? p.getStock() : 0));
        p.setCategory(findCategory(dto.categoryId()));
        return toDto(productRepo.save(p));
    }

    @Transactional
    public void delete(Long id) {
        Product p = findProduct(id);
        productRepo.delete(p);
    }

    private Product findProduct(Long id) {
        return productRepo.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Product not found with id: " + id));
    }

    private Category findCategory(Long id) {
        return categoryRepo.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Category not found with id: " + id));
    }

    private ProductDto toDto(Product p) {
        Long categoryId = p.getCategory() != null ? p.getCategory().getId() : null;
        return new ProductDto(p.getId(), p.getName(), p.getDescription(), p.getPrice(),
                p.getStock() != null ? p.getStock() : 0, categoryId);
    }
}
