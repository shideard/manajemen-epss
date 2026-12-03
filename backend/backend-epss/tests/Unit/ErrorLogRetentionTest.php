<?php

namespace Tests\Unit;

use App\Models\ErrorLog;
use Carbon\CarbonImmutable;
use Tests\TestCase;

class ErrorLogRetentionTest extends TestCase
{
    public function test_error_logs_are_pruned_after_ninety_days(): void
    {
        $this->travelTo(CarbonImmutable::parse('2026-12-02 00:00:00', 'UTC'));

        $cutoff = (new ErrorLog)->prunable()->getBindings()[0];

        $this->assertSame('2026-09-03 00:00:00', $cutoff->format('Y-m-d H:i:s'));
    }
}
