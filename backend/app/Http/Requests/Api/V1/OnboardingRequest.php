<?php

namespace App\Http\Requests\Api\V1;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class OnboardingRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        if ($this->input('password') === '') {
            $this->merge([
                'password' => null,
                'password_confirmation' => null,
            ]);
        }
    }

    public function rules(): array
    {
        return [
            'country_code' => [
                'required',
                'string',
                'size:2',
                Rule::exists('countries', 'code')->where('is_active', true),
            ],
            'ethnicity_slug' => [
                'required',
                'string',
                Rule::exists('ethnicities', 'slug')->where('is_active', true),
            ],
            'timezone' => [
                'required',
                'string',
                Rule::exists('timezones', 'iana')->where('is_active', true),
            ],
            'password' => ['nullable', 'string', 'min:8', 'confirmed'],
        ];
    }

    public function messages(): array
    {
        return [
            'country_code.exists' => 'Please select a valid country.',
            'ethnicity_slug.exists' => 'Please select a valid ethnicity.',
            'timezone.exists' => 'Please select a valid timezone.',
        ];
    }
}
