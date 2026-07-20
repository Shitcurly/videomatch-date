<?php

namespace Database\Seeders;

use App\Models\ThemedEvent;
use App\Services\ThemedEventOccurrenceService;
use Illuminate\Database\Seeder;

class ThemedEventSeeder extends Seeder
{
    public function run(): void
    {
        $themedEvents = [
            [
                'slug' => 'christian-fellowship',
                'title' => 'Christian Fellowship Virtual Singles',
                'description' => 'A warm themed event for Christian singles seeking meaningful connection through guided video introductions.',
                'category' => 'faith',
                'image_path' => null,
                'day_of_week' => 1,
                'start_time' => '18:00:00',
                'end_time' => '19:00:00',
                'timezone' => 'America/New_York',
                'price_cents' => 1500,
                'capacity' => 24,
            ],
            [
                'slug' => 'jewish-mixer',
                'title' => 'Jewish Singles Mixer',
                'description' => 'Curated virtual mixer for Jewish singles — intro reels, mutual interest, then live video moments.',
                'category' => 'faith',
                'image_path' => null,
                'day_of_week' => 3,
                'start_time' => '19:00:00',
                'end_time' => '20:00:00',
                'timezone' => 'America/New_York',
                'price_cents' => 1500,
                'capacity' => 20,
            ],
            [
                'slug' => 'young-professionals',
                'title' => 'Young Professionals Themed Event',
                'description' => 'Connect with ambitious professionals in your age chapter — low pressure, high intention.',
                'category' => 'lifestyle',
                'image_path' => null,
                'day_of_week' => 5,
                'start_time' => '20:00:00',
                'end_time' => '21:00:00',
                'timezone' => 'America/New_York',
                'price_cents' => 2500,
                'capacity' => 30,
            ],
            [
                'slug' => 'latin-singles',
                'title' => 'Latin American Singles Themed Event',
                'description' => 'Celebrating culture and chemistry — bilingual welcome, themed prompts, live themed event energy.',
                'category' => 'culture',
                'image_path' => null,
                'day_of_week' => 4,
                'start_time' => '19:30:00',
                'end_time' => '20:30:00',
                'timezone' => 'America/New_York',
                'price_cents' => 1500,
                'capacity' => 24,
            ],
        ];

        foreach ($themedEvents as $data) {
            ThemedEvent::updateOrCreate(['slug' => $data['slug']], $data);
        }

        app(ThemedEventOccurrenceService::class)->syncAllActive(10);
    }
}
