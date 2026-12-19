<?php

namespace Tests\Feature\Settings;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Inertia\Testing\AssertableInertia as Assert;
use Laravel\Fortify\Features;
use Tests\TestCase;

class SecurityTest extends TestCase
{
    use RefreshDatabase;

    public function test_security_page_is_displayed()
    {
        $this->skipUnlessFortifyHas(Features::twoFactorAuthentication());

        Features::twoFactorAuthentication([
            'confirm' => true,
            'confirmPassword' => true,
        ]);
        /* @chisel-passkeys */
        Features::passkeys([
            'confirmPassword' => true,
        ]);
        /* @end-chisel-passkeys */

        $user = User::factory()->create();

        $this->actingAs($user)
            /* @chisel-password-confirmation */
            ->withSession(['auth.password_confirmed_at' => time()])
            /* @end-chisel-password-confirmation */
            ->get(route('security.edit'))
            ->assertInertia(fn (Assert $page) => $page
                ->component('settings/security')
                /* @chisel-passkeys */
                ->where('canManagePasskeys', true)
                ->where('passkeys', [])
                /* @end-chisel-passkeys */
                ->where('canManageTwoFactor', true)
                ->where('twoFactorEnabled', false),
            );
    }

    /* @chisel-password-confirmation */
    public function test_both_roles_can_view_security_without_confirming()
    {
        foreach (['admin', 'sports_technician'] as $role) {
            $user = User::factory()->create(['role' => $role]);
            $this->actingAs($user)->get(route('security.edit'))->assertOk()
                ->assertInertia(fn (Assert $page) => $page
                    ->component('settings/security')
                    ->where('confirmationExpiresAt', null)
                    ->where('confirmationSecondsRemaining', 0)
                    ->where('passkeys', []));
        }
    }

    public function test_confirmation_unlocks_protected_settings_and_expires()
    {
        $this->skipUnlessFortifyHas(Features::passkeys());
        $this->skipUnlessFortifyHas(Features::twoFactorAuthentication());

        $user = User::factory()->create();
        $user->passkeys()->create([
            'name' => 'Test passkey',
            'credential_id' => base64_encode('test-passkey'),
            'credential' => [],
        ]);
        $this->actingAs($user);

        $this->get(route('security.edit'))->assertInertia(fn (Assert $page) => $page
            ->where('hasPasskeys', true)
            ->where('passkeys', []));
        $this->getJson(route('passkey.registration-options'))->assertStatus(423);
        $this->getJson(route('two-factor.recovery-codes'))->assertStatus(423);
        $this->postJson(route('password.confirm.store'), ['password' => 'wrong-password'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('password')
            ->assertSessionMissing('auth.password_confirmed_at');
        $this->getJson(route('passkey.registration-options'))->assertStatus(423);

        $this->postJson(route('password.confirm.store'), ['password' => 'password'])
            ->assertCreated()
            ->assertSessionHas('auth.password_confirmed_at');
        $this->get(route('security.edit'))->assertInertia(fn (Assert $page) => $page
            ->where('passkeys.0.name', 'Test passkey')
            ->missing('passkeys.0.credential')
            ->missing('passkeys.0.credential_id'));
        $this->getJson(route('passkey.registration-options'))->assertOk();
        $this->postJson(route('two-factor.enable'))->assertOk();

        $this->travel(4)->hours();
        $this->get(route('security.edit'))->assertInertia(fn (Assert $page) => $page
            ->where('confirmationExpiresAt', null)
            ->where('passkeys', []));
        $this->getJson(route('passkey.registration-options'))->assertStatus(423);
        $this->getJson(route('two-factor.recovery-codes'))->assertStatus(423);
    }
    /* @end-chisel-password-confirmation */

    public function test_security_page_renders_without_two_factor_when_feature_is_disabled()
    {
        $this->skipUnlessFortifyHas(Features::twoFactorAuthentication());

        config(['fortify.features' => []]);

        $user = User::factory()->create();

        $this->actingAs($user)
            /* @chisel-password-confirmation */
            ->withSession(['auth.password_confirmed_at' => time()])
            /* @end-chisel-password-confirmation */
            ->get(route('security.edit'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('settings/security')
                /* @chisel-passkeys */
                ->where('canManagePasskeys', false)
                ->where('passkeys', [])
                /* @end-chisel-passkeys */
                ->where('canManageTwoFactor', false)
                ->missing('twoFactorEnabled')
                ->missing('requiresConfirmation'),
            );
    }

    public function test_password_can_be_updated()
    {
        $user = User::factory()->create();

        $response = $this
            ->actingAs($user)
            ->from(route('security.edit'))
            ->put(route('user-password.update'), [
                'current_password' => 'password',
                'password' => 'new-password',
                'password_confirmation' => 'new-password',
            ]);

        $response
            ->assertSessionHasNoErrors()
            ->assertRedirect(route('security.edit'));

        $this->assertTrue(Hash::check('new-password', $user->refresh()->password));
    }

    public function test_correct_password_must_be_provided_to_update_password()
    {
        $user = User::factory()->create();

        $response = $this
            ->actingAs($user)
            ->from(route('security.edit'))
            ->put(route('user-password.update'), [
                'current_password' => 'wrong-password',
                'password' => 'new-password',
                'password_confirmation' => 'new-password',
            ]);

        $response
            ->assertSessionHasErrors('current_password')
            ->assertRedirect(route('security.edit'));
    }
}
