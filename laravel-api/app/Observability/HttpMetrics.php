<?php

namespace App\Observability;

use Prometheus\CollectorRegistry;
use Prometheus\Counter;
use Prometheus\Histogram;
use Prometheus\RenderTextFormat;

class HttpMetrics
{
    private const LABELS = ['method', 'route', 'status'];

    private const BUCKETS = [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1.0, 2.5, 5.0];

    public function __construct(private readonly CollectorRegistry $registry) {}

    public function record(string $method, string $route, int $status, float $durationSeconds): void
    {
        $labels = [$method, $route, (string) $status];

        $this->counter()->inc($labels);
        $this->histogram()->observe($durationSeconds, $labels);
    }

    public function render(): string
    {
        $this->counter();
        $this->histogram();

        return (new RenderTextFormat)->render($this->registry->getMetricFamilySamples());
    }

    private function counter(): Counter
    {
        return $this->registry->getOrRegisterCounter(
            '',
            'http_requests_total',
            'Nombre total de requêtes HTTP',
            self::LABELS,
        );
    }

    private function histogram(): Histogram
    {
        return $this->registry->getOrRegisterHistogram(
            '',
            'http_request_duration_seconds',
            'Durée des requêtes HTTP en secondes',
            self::LABELS,
            self::BUCKETS,
        );
    }
}
