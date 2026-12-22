<?php

namespace Tests\Feature;

use Tests\TestCase;

class ObservabilityTest extends TestCase
{
    public function test_health_endpoints_return_ok(): void
    {
        $this->getJson('/health')->assertOk()->assertJson(['success' => true, 'message' => 'OK']);
        $this->getJson('/api/health')->assertOk()->assertJson(['success' => true, 'message' => 'OK']);
    }

    public function test_metrics_endpoint_exposes_http_requests_total(): void
    {
        $this->getJson('/api/health')->assertOk();

        $response = $this->get('/metrics');

        $response->assertOk();
        $this->assertStringContainsString('text/plain', (string) $response->headers->get('Content-Type'));
        $response->assertSee('http_requests_total{method="GET",route="/api/health",status="200"}', false);
        $response->assertSee('http_request_duration_seconds_bucket', false);
    }

    public function test_request_id_header_is_generated(): void
    {
        $response = $this->getJson('/api/health');

        $response->assertOk();
        $response->assertHeader('X-Request-Id');
        $this->assertNotEmpty($response->headers->get('X-Request-Id'));
    }

    public function test_request_id_header_is_propagated(): void
    {
        $this->withHeaders([
            'X-Request-Id' => 'lab14-test-123',
            'traceparent' => '00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01',
        ])->getJson('/api/health')
            ->assertOk()
            ->assertHeader('X-Request-Id', 'lab14-test-123');
    }
}
