package com.example.shop.observability;

import io.micrometer.core.instrument.Counter;
import io.micrometer.core.instrument.MeterRegistry;
import io.micrometer.core.instrument.Timer;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Supplier;

@Component
public class ProductMetrics {

    private final MeterRegistry meterRegistry;
    private final Map<String, Counter> counters = new ConcurrentHashMap<>();
    private final Map<String, Timer> timers = new ConcurrentHashMap<>();

    public ProductMetrics(MeterRegistry meterRegistry) {
        this.meterRegistry = meterRegistry;
        List.of("create", "update", "delete", "list", "get").forEach(operation -> {
            counter(operation);
            timer(operation);
        });
    }

    public <T> T record(String operation, Supplier<T> action) {
        counter(operation).increment();
        return timer(operation).record(action);
    }

    public void record(String operation, Runnable action) {
        counter(operation).increment();
        timer(operation).record(action);
    }

    private Counter counter(String operation) {
        return counters.computeIfAbsent(operation, op -> Counter.builder("product.operations")
                .description("Nombre total d'opérations sur les produits")
                .tag("operation", op)
                .register(meterRegistry));
    }

    private Timer timer(String operation) {
        return timers.computeIfAbsent(operation, op -> Timer.builder("product.operation.duration")
                .description("Durée des opérations sur les produits")
                .tag("operation", op)
                .publishPercentileHistogram()
                .register(meterRegistry));
    }
}
