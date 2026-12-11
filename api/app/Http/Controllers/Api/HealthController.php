<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class HealthController extends Controller
{
    public function index(): JsonResponse
    {
        $db = 'ok';

        try {
            DB::connection()->getPdo();
        } catch (\Throwable) {
            $db = 'erro';
        }

        return response()->json([
            'status' => $db === 'ok' ? 'ok' : 'degradado',
            'db' => $db,
            'app' => config('app.name'),
        ], $db === 'ok' ? 200 : 503);
    }
}
