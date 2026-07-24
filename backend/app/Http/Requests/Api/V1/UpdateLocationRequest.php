<?php

namespace App\Http\Requests\Api\V1;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateLocationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $merge = [];

        foreach (['state', 'city', 'postal_code', 'timezone'] as $key) {
            if ($this->exists($key) && is_string($this->input($key))) {
                $merge[$key] = trim($this->input($key));
            }
        }

        if (isset($merge['state'])) {
            $merge['state'] = strtoupper($merge['state']);
        }

        if ($merge !== []) {
            $this->merge($merge);
        }
    }

    public function rules(): array
    {
        return [
            'timezone' => [
                'sometimes',
                'nullable',
                'string',
                Rule::exists('timezones', 'iana')->where('is_active', true),
            ],
            'state' => ['sometimes', 'nullable', 'string', 'max:64'],
            'city' => ['sometimes', 'nullable', 'string', 'max:128'],
            'postal_code' => ['sometimes', 'nullable', 'string', 'max:32'],
        ];
    }

    public function messages(): array
    {
        return [
            'timezone.exists' => 'Please select a valid timezone.',
        ];
    }
}
