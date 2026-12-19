<?php

use App\Models\User;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rules\Password;
use Symfony\Component\Console\Command\Command;

Artisan::command('scoreup:staff {email} {--role=sports_technician}', function (): int {
    $email = $this->argument('email');
    $role = $this->option('role');

    if (! is_string($email) || ! is_string($role)) {
        $this->error('An email address and role are required.');

        return Command::FAILURE;
    }

    $email = strtolower(trim($email));

    $validator = Validator::make(compact('email', 'role'), [
        'email' => ['required', 'email', 'max:255', 'unique:users,email'],
        'role' => ['required', 'in:admin,sports_technician'],
    ]);

    if ($validator->fails()) {
        $this->error($validator->errors()->first());

        return Command::FAILURE;
    }

    $name = $this->ask('Staff name');
    $password = $this->secret('Password');
    $validator = Validator::make(compact('name', 'password'), [
        'name' => ['required', 'string', 'max:255'],
        'password' => ['required', 'max:72', Password::min(12)],
    ]);

    if ($validator->fails()) {
        $this->error($validator->errors()->first());

        return Command::FAILURE;
    }

    $user = new User(compact('name', 'email', 'password'));
    $user->role = $role;
    $user->forceFill(['email_verified_at' => now()]);
    $user->save();

    $this->info('Staff account created.');

    return Command::SUCCESS;
})->purpose('Provision a ScoreUp staff account');
