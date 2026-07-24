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

        $merge = [];
        foreach (['state', 'city', 'postal_code'] as $key) {
            if ($this->exists($key) && is_string($this->input($key))) {
                $value = trim($this->input($key));
                $merge[$key] = $value === '' ? null : $value;
            }
        }
        if (isset($merge['state']) && $merge['state'] !== null) {
            $merge['state'] = strtoupper($merge['state']);
        }
        if ($merge !== []) {
            $this->merge($merge);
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
            'state' => ['nullable', 'string', 'max:64'],
            'city' => ['nullable', 'string', 'max:128'],
            'postal_code' => ['nullable', 'string', 'max:32'],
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
