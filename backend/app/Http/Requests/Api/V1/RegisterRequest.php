<?php

namespace App\Http\Requests\Api\V1;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class RegisterRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'first_name' => ['required', 'string', 'max:100'],
            'last_name' => ['required', 'string', 'max:100'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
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
