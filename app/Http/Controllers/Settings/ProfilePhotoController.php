<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\ScoreUp\ProfilePhoto;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Throwable;

class ProfilePhotoController extends Controller
{
    public function show(Request $request, string $photo): StreamedResponse
    {
        abort_unless($request->user()->profile_photo_id === $photo, 404);

        $disk = Storage::disk('local');
        $path = ProfilePhoto::path($photo);
        abort_unless($disk->exists($path), 404);

        return $disk->response($path, 'profile.webp', [
            'Content-Type' => 'image/webp',
            'X-Content-Type-Options' => 'nosniff',
            'Cache-Control' => 'private, no-store',
        ]);
    }

    public function store(Request $request, ProfilePhoto $photos): RedirectResponse
    {
        $request->validate([
            'photo' => ['required', 'file', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120', 'dimensions:max_width=4096,max_height=4096'],
        ]);

        $photo = (string) Str::uuid();

        try {
            $photos->store($photo, $request->file('photo'));
            $previous = $this->changePhoto($request->user(), $photo);
        } catch (Throwable $error) {
            ProfilePhoto::remove($photo);

            throw $error;
        }

        ProfilePhoto::remove($previous);
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Profile picture saved.']);

        return to_route('profile.edit');
    }

    public function destroy(Request $request): RedirectResponse
    {
        ProfilePhoto::remove($this->changePhoto($request->user(), null));
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Profile picture removed.']);

        return to_route('profile.edit');
    }

    private function changePhoto(User $user, ?string $photo): ?string
    {
        return DB::transaction(function () use ($user, $photo): ?string {
            $locked = User::query()->lockForUpdate()->findOrFail($user->id);
            $previous = $locked->profile_photo_id;
            $locked->profile_photo_id = $photo;
            $locked->save();

            return $previous;
        });
    }
}
