<?php

namespace App\Http\Controllers\Admin;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\ErrorLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ErrorLogController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        abort_unless($request->user()?->role === UserRole::SUPER_ADMIN_BIDANG, 403);

        $request->validate(['severity' => ['sometimes', Rule::in(['critical', 'warning', 'info'])]]);

        $query = ErrorLog::query();
        if ($request->filled('severity')) {
            $query->where('severity', $request->string('severity'));
        }

        $logs = $query->orderByDesc('created_at')->orderByDesc('id')->paginate(50);

        return response()->json([
            'data' => $logs->getCollection()->map(fn (ErrorLog $log) => [
                'id' => $log->id,
                'severity' => $log->severity,
                'exception_class' => $log->exception_class,
                'message' => $log->message,
                'path' => $log->path,
                'method' => $log->method,
                'status_code' => $log->status_code,
                'location' => $log->location,
                'stack_trace' => $log->stack_trace,
                'created_at' => $log->created_at,
            ]),
            'meta' => [
                'current_page' => $logs->currentPage(),
                'last_page' => $logs->lastPage(),
                'total' => $logs->total(),
            ],
        ]);
    }
}
