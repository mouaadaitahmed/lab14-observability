package com.example.shop.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.Map;

@Tag(name = "Santé", description = "État de l'API")
@RestController
public class HealthController {

    @Operation(summary = "Vérifier que l'API est en ligne")
    @GetMapping({"/health", "/api/health"})
    public Map<String, Object> health() {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("success", true);
        body.put("message", "API en ligne");
        return body;
    }
}
