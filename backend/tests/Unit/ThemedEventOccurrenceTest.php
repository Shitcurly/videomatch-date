<?php

namespace Tests\Unit;

use App\Models\ThemedEventOccurrence;
use Carbon\Carbon;
use Tests\TestCase;

class ThemedEventOccurrenceTest extends TestCase
{
    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    public function test_room_stays_in_lobby_until_the_scheduled_start(): void
    {
        $occurrence = new ThemedEventOccurrence([
            'starts_at' => Carbon::parse('2026-07-21 14:00:00 UTC'),
            'ends_at' => Carbon::parse('2026-07-21 15:00:00 UTC'),
        ]);

        Carbon::setTestNow('2026-07-21 13:59:50 UTC');
        $this->assertSame('lobby', $occurrence->roomPhase());

        Carbon::setTestNow('2026-07-21 14:00:00 UTC');
        $this->assertSame('live', $occurrence->roomPhase());

        Carbon::setTestNow('2026-07-21 15:00:01 UTC');
        $this->assertSame('ended', $occurrence->roomPhase());
    }
}
