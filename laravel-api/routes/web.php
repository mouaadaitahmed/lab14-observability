<?php

use App\Http\Controllers\MetricsController;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return view('welcome');
});

Route::get('/health', fn () => response()->json([
    'success' => true,
    'message' => 'OK',
]));

Route::get('/metrics', MetricsController::class);
