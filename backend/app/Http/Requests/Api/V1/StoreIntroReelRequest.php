<?php

namespace App\Http\Requests\Api\V1;

use Illuminate\Foundation\Http\FormRequest;

class StoreIntroReelRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        if ($this->hasFile('video')) {
            return [
                'video' => [
                    'required',
                    'file',
                    'mimetypes:video/mp4,video/webm,video/quicktime',
                    'max:102400', // 100MB
                ],
            ];
        }

        return [
            'external_url' => [
                'required',
                'url',
                'regex:/^https?:\/\/(www\.)?(youtube\.com|youtu\.be|vimeo\.com)\/.+/i',
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'video.required' => 'Please select a video file before uploading.',
            'external_url.regex' => 'Please provide a valid YouTube or Vimeo link.',
        ];
    }
}
