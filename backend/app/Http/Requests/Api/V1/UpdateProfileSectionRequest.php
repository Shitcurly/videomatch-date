<?php

namespace App\Http\Requests\Api\V1;

use Illuminate\Foundation\Http\FormRequest;

class UpdateProfileSectionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $section = $this->route('section');

        return [
            'data' => ['required', 'array'],
            ...match ($section) {
                'appearance' => [
                    'data.height' => ['nullable', 'string', 'max:32'],
                    'data.weight' => ['nullable', 'string', 'max:32'],
                    'data.body_type' => ['nullable', 'string', 'max:64'],
                    'data.hair_color' => ['nullable', 'string', 'max:64'],
                    'data.eye_color' => ['nullable', 'string', 'max:64'],
                ],
                'education' => [
                    'data.education' => ['nullable', 'string', 'max:128'],
                    'data.religion' => ['nullable', 'string', 'max:128'],
                    'data.political_views' => ['nullable', 'string', 'max:128'],
                ],
                'personality' => [
                    'data.social_level' => ['nullable', 'string', 'max:128'],
                    'data.looking_for' => ['nullable', 'string', 'max:256'],
                    'data.smoke' => ['nullable', 'string', 'max:32'],
                    'data.drink' => ['nullable', 'string', 'max:32'],
                ],
                'skills' => [
                    'data.strengths' => ['nullable', 'string', 'max:1000'],
                ],
                default => abort(404, 'Unknown profile section.'),
            },
        ];
    }
}
