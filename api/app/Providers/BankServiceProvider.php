<?php

namespace App\Providers;

use App\Contracts\Bank\BankProvider;
use App\Providers\Bank\MockProvider;
use Illuminate\Support\ServiceProvider;

class BankServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        // Trocar MockProvider por PluggyProvider é só apontar BANK_PROVIDER=pluggy
        // e registrar a implementação aqui. O domínio não muda.
        $this->app->bind(BankProvider::class, function () {
            return match (config('services.bank_provider')) {
                default => $this->app->make(MockProvider::class),
            };
        });
    }
}
