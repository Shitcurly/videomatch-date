<?php

namespace App\Services;

use App\Models\IntroReel;
use App\Models\UserProfile;

class ProfileCompletionService
{
    /** @return array<string, mixed> */
    public function calculate(UserProfile $profile, ?IntroReel $reel): array
    {
        $sections = [
            'avatar' => [
                'label' => 'Profile photo',
                'weight' => 10,
                'complete' => ! empty($profile->avatar_path),
            ],
            'appearance' => [
                'label' => 'Appearance',
                'weight' => 15,
                'complete' => $this->sectionFilled($profile->appearance, ['height', 'body_type']),
            ],
            'education' => [
                'label' => 'Education & beliefs',
                'weight' => 15,
                'complete' => $this->sectionFilled($profile->education, ['education', 'religion']),
            ],
            'personality' => [
                'label' => 'More about you',
                'weight' => 15,
                'complete' => $this->sectionFilled($profile->personality, ['social_level', 'looking_for']),
            ],
            'skills' => [
                'label' => 'What you are really good at',
                'weight' => 10,
                'complete' => $this->sectionFilled($profile->skills, ['strengths']),
            ],
            'intro_reel' => [
                'label' => 'Intro reel',
                'weight' => 35,
                'complete' => $reel && $reel->status === 'ready',
            ],
        ];

        $percent = 0;
        foreach ($sections as $section) {
            if ($section['complete']) {
                $percent += $section['weight'];
            }
        }

        return [
            'percent' => min(100, $percent),
            'sections' => $sections,
        ];
    }

    public function sync(UserProfile $profile, ?IntroReel $reel): int
    {
        $result = $this->calculate($profile, $reel);
        $profile->update(['completion_percent' => $result['percent']]);

        return $result['percent'];
    }

    private function sectionFilled(?array $data, array $requiredKeys): bool
    {
        if (empty($data)) {
            return false;
        }

        foreach ($requiredKeys as $key) {
            if (empty($data[$key])) {
                return false;
            }
        }

        return true;
    }
}
