<?php

namespace Database\Seeders;

use App\Models\IntroReel;
use App\Models\User;
use App\Models\UserProfile;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DemoUsersSeeder extends Seeder
{
    public function run(): void
    {
        $demos = [
            ['first_name' => 'Alex', 'last_name' => 'Rivera', 'email' => 'alex.demo@videomatch.test', 'gender' => 'male'],
            ['first_name' => 'Jordan', 'last_name' => 'Lee', 'email' => 'jordan.demo@videomatch.test', 'gender' => 'female'],
            ['first_name' => 'Sam', 'last_name' => 'Patel', 'email' => 'sam.demo@videomatch.test', 'gender' => 'non-binary'],
            ['first_name' => 'Morgan', 'last_name' => 'Chen', 'email' => 'morgan.demo@videomatch.test', 'gender' => 'female'],
            ['first_name' => 'Taylor', 'last_name' => 'Brooks', 'email' => 'taylor.demo@videomatch.test', 'gender' => 'male'],
        ];

        foreach ($demos as $data) {
            $user = User::updateOrCreate(
                ['email' => $data['email']],
                [
                    'name' => $data['first_name'].' '.$data['last_name'],
                    'first_name' => $data['first_name'],
                    'last_name' => $data['last_name'],
                    'password' => Hash::make('password'),
                    'country_code' => 'US',
                    'ethnicity_slug' => 'mixed',
                    'timezone' => 'America/New_York',
                ]
            );

            UserProfile::updateOrCreate(
                ['user_id' => $user->id],
                [
                    'headline' => 'Here for something real',
                    'bio' => 'I value warmth, curiosity, and showing up authentically on video.',
                    'gender' => $data['gender'],
                    'appearance' => ['height' => "5'10\"", 'body_type' => 'Athletic'],
                    'education' => ['education' => 'Graduate degree', 'religion' => 'Spiritual'],
                    'personality' => [
                        'social_level' => 'Ambivert',
                        'looking_for' => 'Long-term relationship',
                        'smoke' => 'No',
                        'drink' => 'Socially',
                    ],
                    'skills' => ['strengths' => 'Listening, cooking, making people laugh'],
                    'completion_percent' => 85,
                ]
            );

            IntroReel::updateOrCreate(
                ['user_id' => $user->id],
                [
                    'source' => 'youtube',
                    'external_url' => 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
                    'status' => 'ready',
                ]
            );
        }
    }
}
