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
            'birth_date' => ['sometimes', 'nullable', 'date', 'before:today'],
            'gender' => ['sometimes', 'nullable', 'string', 'in:male,female,non-binary,other,prefer-not-to-say'],
        ];
    }

    public function attributes(): array
    {
        return [
            'headline' => 'headline',
            'bio' => 'bio',
            'birth_date' => 'birth date',
            'gender' => 'gender',
        ];
    }

    public function messages(): array
    {
        return [
            'birth_date.before' => 'Birth date must be in the past.',
            'birth_date.date' => 'Enter a valid birth date.',
            'gender.in' => 'Choose a valid gender option.',
        ];
    }
}
