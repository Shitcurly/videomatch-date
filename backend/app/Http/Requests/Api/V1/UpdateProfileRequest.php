<?php

namespace App\Http\Requests\Api\V1;

use Illuminate\Foundation\Http\FormRequest;

class UpdateProfileRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'headline' => ['sometimes', 'nullable', 'string', 'max:160'],
            'bio' => ['sometimes', 'nullable', 'string', 'max:2000'],
            'birth_date' => [
                'sometimes', 'nullable', 'date',
                'before_or_equal:'.now()->subYears(18)->format('Y-m-d'),
                'after:'.now()->subYears(120)->format('Y-m-d'),
            ],
            'gender' => ['sometimes', 'nullable', 'string', 'in:male,female,non-binary,other,prefer-not-to-say'],
            'seeking_genders' => ['sometimes', 'nullable', 'array'],
            'seeking_genders.*' => ['string', 'in:male,female,non-binary,other'],
            'pref_age_min' => ['sometimes', 'nullable', 'integer', 'min:18', 'max:120'],
            'pref_age_max' => ['sometimes', 'nullable', 'integer', 'min:18', 'max:120', 'gte:pref_age_min'],
        ];
    }

    public function attributes(): array
    {
        return [
            'headline' => 'headline',
            'bio' => 'bio',
            'birth_date' => 'birth date',
            'gender' => 'gender',
            'seeking_genders' => 'who you want to meet',
            'pref_age_min' => 'minimum age',
            'pref_age_max' => 'maximum age',
        ];
    }

    public function messages(): array
    {
        return [
            'birth_date.before_or_equal' => 'You must be at least 18 years old.',
            'birth_date.after' => 'Enter a valid birth date.',
            'birth_date.date' => 'Enter a valid birth date.',
            'gender.in' => 'Choose a valid gender option.',
            'pref_age_max.gte' => 'The maximum age must be greater than or equal to the minimum age.',
        ];
    }
}
