<?php

namespace Database\Seeders;

use App\Models\Country;
use App\Models\Ethnicity;
use App\Models\Timezone;
use Illuminate\Database\Seeder;

class ReferenceDataSeeder extends Seeder
{
    public function run(): void
    {
        $countries = [
            ['code' => 'US', 'name' => 'United States'],
            ['code' => 'CA', 'name' => 'Canada'],
        ];

        foreach ($countries as $country) {
            Country::updateOrCreate(['code' => $country['code']], $country);
        }

        $ethnicities = [
            ['slug' => 'prefer-not-to-say', 'name' => 'Prefer not to say'],
            ['slug' => 'asian', 'name' => 'Asian'],
            ['slug' => 'black', 'name' => 'Black / African American'],
            ['slug' => 'hispanic', 'name' => 'Hispanic / Latino'],
            ['slug' => 'middle-eastern', 'name' => 'Middle Eastern'],
            ['slug' => 'native-american', 'name' => 'Native American'],
            ['slug' => 'pacific-islander', 'name' => 'Pacific Islander'],
            ['slug' => 'white', 'name' => 'White'],
            ['slug' => 'mixed', 'name' => 'Mixed / Multiracial'],
            ['slug' => 'other', 'name' => 'Other'],
        ];

        foreach ($ethnicities as $ethnicity) {
            Ethnicity::updateOrCreate(['slug' => $ethnicity['slug']], $ethnicity);
        }

        $timezones = [
            ['iana' => 'America/New_York', 'label' => 'Eastern Time', 'offset' => 'UTC-5/-4'],
            ['iana' => 'America/Chicago', 'label' => 'Central Time', 'offset' => 'UTC-6/-5'],
            ['iana' => 'America/Denver', 'label' => 'Mountain Time', 'offset' => 'UTC-7/-6'],
            ['iana' => 'America/Los_Angeles', 'label' => 'Pacific Time', 'offset' => 'UTC-8/-7'],
            ['iana' => 'America/Phoenix', 'label' => 'Arizona', 'offset' => 'UTC-7'],
            ['iana' => 'America/Anchorage', 'label' => 'Alaska', 'offset' => 'UTC-9/-8'],
            ['iana' => 'Pacific/Honolulu', 'label' => 'Hawaii', 'offset' => 'UTC-10'],
            ['iana' => 'America/Toronto', 'label' => 'Eastern — Canada', 'offset' => 'UTC-5/-4'],
            ['iana' => 'America/Vancouver', 'label' => 'Pacific — Canada', 'offset' => 'UTC-8/-7'],
        ];

        foreach ($timezones as $timezone) {
            Timezone::updateOrCreate(['iana' => $timezone['iana']], $timezone);
        }
    }
}
