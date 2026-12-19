<?php

namespace App\Listeners;

use App\Models\User;
use Illuminate\Auth\Events\Login;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

class RecordSuccessfulLogin
{
    public function handle(Login $event): void
    {
        if ($event->guard === 'web' && $event->user instanceof User) {
            if ($event->remember && Auth::guard($event->guard)->viaRemember()) {
                return;
            }

            DB::table('users')->where('id', $event->user->id)->update([
                'previous_login_at' => DB::raw('last_login_at'),
                'last_login_at' => now(),
            ]);
            $event->user->refresh();
        }
    }
}
