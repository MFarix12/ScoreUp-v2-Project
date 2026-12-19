<?php

namespace App\ScoreUp;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class ProfilePhoto
{
    private const SIZE = 384;

    public static function path(string $id): string
    {
        return 'profile-photos/'.$id.'.webp';
    }

    public static function remove(?string $id): void
    {
        if ($id !== null) {
            Storage::disk('local')->delete(self::path($id));
        }
    }

    public function store(string $id, UploadedFile $file): void
    {
        if (! function_exists('imagewebp')) {
            throw ValidationException::withMessages(['photo' => 'Photo processing is unavailable. Please contact support.']);
        }

        $bytes = $file->get();
        $image = $bytes === false ? false : @imagecreatefromstring($bytes);
        if ($image === false) {
            throw ValidationException::withMessages(['photo' => 'This image could not be opened.']);
        }

        $width = imagesx($image);
        $height = imagesy($image);
        $edge = min($width, $height);
        $photo = imagecreatetruecolor(self::SIZE, self::SIZE);
        imagealphablending($photo, false);
        imagesavealpha($photo, true);
        imagecopyresampled($photo, $image, 0, 0, intdiv($width - $edge, 2), intdiv($height - $edge, 2), self::SIZE, self::SIZE, $edge, $edge);

        ob_start();
        try {
            $encoded = imagewebp($photo, null, 85);
            $contents = ob_get_contents();
        } finally {
            ob_end_clean();
        }

        if (! $encoded || ! $contents || ! Storage::disk('local')->put(self::path($id), $contents)) {
            throw ValidationException::withMessages(['photo' => 'The picture could not be saved. Please try again.']);
        }
    }
}
