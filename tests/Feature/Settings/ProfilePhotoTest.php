<?php

namespace Tests\Feature\Settings;

use App\Models\User;
use App\ScoreUp\ProfilePhoto;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ProfilePhotoTest extends TestCase
{
    use RefreshDatabase;

    public function test_both_roles_can_upload_replace_and_remove_their_own_picture(): void
    {
        $disk = Storage::fake('local');
        foreach (['admin', 'sports_technician'] as $role) {
            $user = User::factory()->create(['role' => $role]);
            $this->actingAs($user)->post(route('profile.photo.store'), [
                'photo' => UploadedFile::fake()->image('photo.png', 640, 512),
            ])->assertSessionHasNoErrors()->assertRedirect(route('profile.edit'));

            $user->refresh();
            $first = $user->profile_photo_id;
            $firstUrl = $user->avatar;
            $file = $disk->get(ProfilePhoto::path($first));
            $image = getimagesizefromstring($file);
            $this->assertSame([384, 384, IMAGETYPE_WEBP], array_slice($image, 0, 3));
            $this->get($firstUrl)->assertOk()->assertHeader('Content-Type', 'image/webp');
            $this->get(route('profile.edit'))->assertInertia(fn (Assert $page) => $page->where('auth.user.avatar', $firstUrl));
            $this->get(route('dashboard'))->assertInertia(fn (Assert $page) => $page->where('auth.user.avatar', $firstUrl));

            $this->actingAs(User::factory()->create())->get($firstUrl)->assertNotFound();

            $this->actingAs($user)->post(route('profile.photo.store'), [
                'photo' => UploadedFile::fake()->image('replacement.jpg'),
            ])->assertSessionHasNoErrors()->assertRedirect(route('profile.edit'));
            $user->refresh();
            $second = $user->profile_photo_id;
            $this->assertNotSame($first, $second);
            $disk->assertMissing(ProfilePhoto::path($first));
            $disk->assertExists(ProfilePhoto::path($second));

            $this->post(route('logout'));
            $this->post(route('login.store'), ['email' => $user->email, 'password' => 'password'])->assertSessionHasNoErrors();
            $this->get(route('profile.edit'))->assertInertia(fn (Assert $page) => $page->where('auth.user.avatar', $user->avatar));

            $this->delete(route('profile.photo.destroy'))->assertRedirect(route('profile.edit'));
            $disk->assertMissing(ProfilePhoto::path($second));
            $this->assertNull($user->refresh()->avatar);
        }
    }

    public function test_upload_rejects_excess_size_and_non_image_content(): void
    {
        $disk = Storage::fake('local');
        $user = User::factory()->create();
        $this->actingAs($user);

        foreach ([
            UploadedFile::fake()->image('oversized.png')->size(5121),
            UploadedFile::fake()->createWithContent('invalid.jpg', 'this is not a picture'),
            UploadedFile::fake()->createWithContent('disallowed.svg', '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>'),
        ] as $file) {
            $this->post(route('profile.photo.store'), ['photo' => $file])->assertSessionHasErrors('photo');
        }

        $this->assertSame([], $disk->allFiles());
        $this->assertNull($user->refresh()->profile_photo_id);
    }

    public function test_deleting_an_account_cleans_up_its_picture(): void
    {
        $disk = Storage::fake('local');
        $user = User::factory()->create();
        $this->actingAs($user)->post(route('profile.photo.store'), [
            'photo' => UploadedFile::fake()->image('photo.png'),
        ])->assertSessionHasNoErrors();
        $path = ProfilePhoto::path($user->refresh()->profile_photo_id);
        $disk->assertExists($path);

        $this->delete(route('profile.destroy'), ['password' => 'password'])->assertRedirect(route('home'));
        $disk->assertMissing($path);
    }
}
