<?php

return [

    'service_name' => env('OTEL_SERVICE_NAME', 'laravel-api'),

    'otel' => [
        'exporter_otlp_endpoint' => env('OTEL_EXPORTER_OTLP_ENDPOINT', 'http://otel-collector:4318'),
        'exporter_otlp_protocol' => env('OTEL_EXPORTER_OTLP_PROTOCOL', 'http/protobuf'),
        'traces_exporter' => env('OTEL_TRACES_EXPORTER', 'otlp'),
        'metrics_exporter' => env('OTEL_METRICS_EXPORTER', 'prometheus'),
        'logs_exporter' => env('OTEL_LOGS_EXPORTER', 'otlp'),
        'resource_attributes' => env('OTEL_RESOURCE_ATTRIBUTES', 'service.name=laravel-api'),
    ],

];
