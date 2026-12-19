<?php

namespace Tests\Feature\Settings;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class PreviousLoginTest extends TestCase
{
    use RefreshDatabase;

    public function test_restoring_a_remembered_session_does_not_record_another_sign_in(): void
    {
        $user = User::factory()->create();
        $guard = Auth::guard('web');
        $cookieName = $guard->getRecallerName();
        $response = $this->post(route('login.store'), [
            'email' => $user->email,
            'password' => 'password',
            'remember' => true,
        ])->assertSessionHasNoErrors()->assertCookie($cookieName);
        $cookie = $response->getCookie($cookieName);
        $first = DB::table('users')->where('id', $user->id)->value('last_login_at');
        $this->assertNotNull($first);

        session()->forget($guard->getName());
        Auth::forgetGuards();
        $this->travel(1)->hour();

        $this->withCookie($cookieName, $cookie->getValue())->get(route('profile.edit'))
            ->assertInertia(fn (Assert $page) => $page->where('auth.user.id', $user->id)->where('auth.previousLogin', null));
        $this->assertTrue(Auth::guard('web')->viaRemember());
        $this->assertSame($first, DB::table('users')->where('id', $user->id)->value('last_login_at'));
    }

    public function test_previous_login_is_set_only_by_successful_sign_ins_and_displayed_in_malaysia_time(): void
    {
        $user = User::factory()->create();
        $record = fn () => DB::table('users')->where('id', $user->id)->first();
        $credentials = ['email' => $user->email, 'password' => 'password'];

        $this->travelTo(now()->setDate(2026, 12, 19)->setTime(1, 45));
        $this->post(route('login.store'), [...$credentials, 'password' => 'wrong-password'])->assertSessionHasErrors();
        $this->assertNull($record()->last_login_at);

        $this->post(route('login.store'), $credentials)->assertSessionHasNoErrors();
        $first = $record()->last_login_at;
        $this->assertNotNull($first);
        $this->get(route('profile.edit'))->assertInertia(fn (Assert $page) => $page
            ->where('auth.previousLogin', null)
            ->where('auth.lastLogin', '19/12/2026, 09:45 AM'));
        $this->post(route('logout'));

        $this->travel(2)->hours();
        $this->post(route('login.store'), $credentials)->assertSessionHasNoErrors();
        $second = $record()->last_login_at;
        $this->assertNotSame($first, $second);

        $this->travel(1)->minute();
        $this->get(route('profile.edit'))->assertInertia(fn (Assert $page) => $page->where('auth.previousLogin', '19/12/2026, 09:45 AM'));
        $this->get(route('appearance.edit'))->assertInertia(fn (Assert $page) => $page
            ->where('auth.previousLogin', '19/12/2026, 09:45 AM')
            ->where('auth.lastLogin', '19/12/2026, 11:45 AM'));
        $this->get(route('security.edit'))->assertInertia(fn (Assert $page) => $page
            ->where('auth.previousLogin', '19/12/2026, 09:45 AM')
            ->where('auth.lastLogin', '19/12/2026, 11:45 AM'));
        $this->postJson(route('password.confirm.store'), ['password' => 'password'])->assertCreated();
        $this->get(route('security.edit'))->assertInertia(fn (Assert $page) => $page->where('auth.previousLogin', '19/12/2026, 09:45 AM'));
        $this->assertSame($second, $record()->last_login_at);
        $this->assertSame($first, $record()->previous_login_at);
    }
}
