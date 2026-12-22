<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\Response;

class RequestIdMiddleware
{
    public function handle(Request $request, Closure $next): Response
    {
        $requestId = $request->header('X-Request-Id');

        if (! is_string($requestId) || preg_match('/^[A-Za-z0-9._-]{1,128}$/', $requestId) !== 1) {
            $requestId = (string) Str::uuid();
        }

        $request->attributes->set('request_id', $requestId);
        $request->attributes->set('trace_id', $this->traceId($request->header('traceparent')));

        $response = $next($request);
        $response->headers->set('X-Request-Id', $requestId);

        return $response;
    }

    private function traceId(?string $traceparent): ?string
    {
        if ($traceparent === null) {
            return null;
        }

        $parts = explode('-', trim($traceparent));

        if (count($parts) < 4 || strlen($parts[1]) !== 32 || ! ctype_xdigit($parts[1])) {
            return null;
        }

        $traceId = strtolower($parts[1]);

        return $traceId === str_repeat('0', 32) ? null : $traceId;
    }
}
