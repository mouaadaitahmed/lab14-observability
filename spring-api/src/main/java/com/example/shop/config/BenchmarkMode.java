package com.example.shop.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component("benchmarkMode")
public class BenchmarkMode {

    private final boolean enabled;

    public BenchmarkMode(@Value("${app.benchmark-mode:false}") boolean enabled) {
        this.enabled = enabled;
    }

    public boolean isEnabled() {
        return enabled;
    }
}
