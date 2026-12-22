<?php

namespace App\Http\Controllers;

use App\Observability\HttpMetrics;
use Illuminate\Http\Response;
use Prometheus\RenderTextFormat;

class MetricsController extends Controller
{
    public function __invoke(HttpMetrics $metrics): Response
    {
        return response($metrics->render(), 200, [
            'Content-Type' => RenderTextFormat::MIME_TYPE,
        ]);
    }
}
