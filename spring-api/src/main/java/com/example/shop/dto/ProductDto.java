package com.example.shop.dto;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record ProductDto(
        Long id,
        @NotBlank(message = "Le nom est obligatoire") String name,
        String description,
        @NotNull(message = "Le prix est obligatoire") @Positive(message = "Le prix doit être positif") Double price,
        @Min(value = 0, message = "Le stock ne peut pas être négatif") Integer stock,
        @NotNull(message = "La catégorie est obligatoire")
        @JsonProperty("category_id") @JsonAlias("categoryId") Long categoryId
) {
}
