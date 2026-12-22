<?php

namespace App\Http\Middleware;

use App\Observability\HttpMetrics;
use Closure;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Throwable;

class MetricsMiddleware
{
    public function __construct(private readonly HttpMetrics $metrics) {}

    public function handle(Request $request, Closure $next): Response
    {
        $start = hrtime(true);

        try {
            $response = $next($request);
        } catch (Throwable $e) {
            $this->record($request, $this->statusCode($e), $start);

            throw $e;
        }

        $this->record($request, $response->getStatusCode(), $start);

        return $response;
    }

    private function record(Request $request, int $status, int $start): void
    {
        $durationSeconds = (hrtime(true) - $start) / 1_000_000_000;
        $route = $request->route()?->uri();
        $route = $route === null ? 'unmatched' : '/'.ltrim($route, '/');

        $this->metrics->record($request->method(), $route, $status, $durationSeconds);

        Log::channel('json')->info('http_request', [
            'service' => config('observability.service_name', 'laravel-api'),
            'request_id' => $request->attributes->get('request_id'),
            'trace_id' => $request->attributes->get('trace_id'),
            'method' => $request->method(),
            'route' => $route,
            'status' => $status,
            'duration_ms' => round($durationSeconds * 1000, 3),
        ]);
    }

    private function statusCode(Throwable $e): int
    {
        return match (true) {
            $e instanceof HttpExceptionInterface => $e->getStatusCode(),
            $e instanceof ValidationException => $e->status,
            $e instanceof AuthenticationException => 401,
            $e instanceof AuthorizationException => 403,
            $e instanceof ModelNotFoundException => 404,
            default => 500,
        };
    }
}
