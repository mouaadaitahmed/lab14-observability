package com.example.shop.service;

import com.example.shop.dto.CategoryDto;
import com.example.shop.dto.ProductDto;
import com.example.shop.entity.Category;
import com.example.shop.repository.CategoryRepository;
import com.example.shop.repository.ProductRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class CategoryService {

    private final CategoryRepository categoryRepo;
    private final ProductRepository productRepo;

    @Transactional
    public CategoryDto create(CategoryDto dto) {
        Category c = new Category();
        c.setName(dto.name());
        return toDto(categoryRepo.save(c));
    }

    @Transactional(readOnly = true)
    public CategoryDto getById(Long id) {
        return toDto(findCategory(id));
    }

    @Transactional(readOnly = true)
    public List<CategoryDto> findAll() {
        return categoryRepo.findAll()
                .stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ProductDto> getProducts(Long id) {
        findCategory(id);
        return productRepo.findByCategoryId(id)
                .stream()
                .map(p -> new ProductDto(p.getId(), p.getName(), p.getDescription(), p.getPrice(),
                        p.getStock() != null ? p.getStock() : 0, id))
                .toList();
    }

    @Transactional
    public CategoryDto update(Long id, CategoryDto dto) {
        Category c = findCategory(id);
        c.setName(dto.name());
        return toDto(categoryRepo.save(c));
    }

    @Transactional
    public void delete(Long id) {
        categoryRepo.delete(findCategory(id));
    }

    private Category findCategory(Long id) {
        return categoryRepo.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Category not found with id: " + id));
    }

    private CategoryDto toDto(Category c) {
        return new CategoryDto(c.getId(), c.getName());
    }
}
