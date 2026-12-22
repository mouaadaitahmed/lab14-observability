<?php

namespace Tests\Feature;

use App\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class BenchmarkModeTest extends TestCase
{
    use RefreshDatabase;

    protected function tearDown(): void
    {
        // Ne pas laisser le mode benchmark actif pour les tests suivants.
        putenv('BENCHMARK_MODE');
        unset($_ENV['BENCHMARK_MODE'], $_SERVER['BENCHMARK_MODE']);

        parent::tearDown();
    }

    public function test_guest_cannot_write_products_by_default(): void
    {
        $product = Product::factory()->create();

        $this->postJson('/api/products', ['name' => 'Produit', 'price' => 10, 'stock' => 1])
            ->assertUnauthorized();
        $this->putJson("/api/products/{$product->id}", ['name' => 'Modifié'])
            ->assertUnauthorized();
        $this->deleteJson("/api/products/{$product->id}")
            ->assertUnauthorized();
    }

    public function test_health_endpoints_are_public(): void
    {
        $this->getJson('/api/health')
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('message', 'OK');

        $this->getJson('/health')
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('message', 'OK');
    }

    public function test_product_pagination_default_and_aliases(): void
    {
        Product::factory()->count(25)->create();

        // Défaut : 20 par page.
        $this->getJson('/api/products')
            ->assertOk()
            ->assertJsonCount(20, 'data')
            ->assertJsonPath('meta.per_page', 20)
            ->assertJsonPath('meta.total', 25);

        $this->getJson('/api/products?per_page=5&page=2')
            ->assertOk()
            ->assertJsonCount(5, 'data')
            ->assertJsonPath('meta.per_page', 5)
            ->assertJsonPath('meta.current_page', 2);

        // Alias limit et size.
        $this->getJson('/api/products?limit=3')
            ->assertOk()
            ->assertJsonCount(3, 'data')
            ->assertJsonPath('meta.per_page', 3);

        $this->getJson('/api/products?size=4')
            ->assertOk()
            ->assertJsonCount(4, 'data')
            ->assertJsonPath('meta.per_page', 4);

        // per_page reste prioritaire sur les alias, et le maximum est 100.
        $this->getJson('/api/products?per_page=2&limit=3&size=4')
            ->assertOk()
            ->assertJsonPath('meta.per_page', 2);

        $this->getJson('/api/products?limit=500')
            ->assertOk()
            ->assertJsonPath('meta.per_page', 100);
    }

    public function test_guest_can_write_products_in_benchmark_mode(): void
    {
        $this->enableBenchmarkMode();

        // Création sans token, slug et is_active omis : slug généré, actif par défaut.
        $created = $this->postJson('/api/products', [
            'name' => 'Produit benchmark',
            'description' => 'Créé sans authentification',
            'price' => 19.99,
            'stock' => 10,
        ])->assertCreated()
            ->assertJsonPath('data.slug', 'produit-benchmark')
            ->assertJsonPath('data.is_active', true);

        $productId = $created->json('data.id');

        // Même nom une deuxième fois : le slug automatique reste unique.
        $this->postJson('/api/products', [
            'name' => 'Produit benchmark',
            'price' => 19.99,
            'stock' => 10,
        ])->assertCreated()
            ->assertJsonPath('data.slug', 'produit-benchmark-2');

        // Modification sans token et sans slug : le slug ne change pas.
        $this->putJson("/api/products/{$productId}", [
            'name' => 'Produit benchmark modifié',
            'price' => 24.99,
            'stock' => 8,
        ])->assertOk()
            ->assertJsonPath('data.name', 'Produit benchmark modifié')
            ->assertJsonPath('data.slug', 'produit-benchmark');

        // Les autres endpoints restent protégés, même en mode benchmark.
        $this->postJson('/api/categories', ['name' => 'Catégorie'])
            ->assertUnauthorized();
        $this->getJson('/api/customers')->assertUnauthorized();

        // Suppression sans token.
        $this->deleteJson("/api/products/{$productId}")->assertOk();
        $this->assertDatabaseMissing('products', ['id' => $productId]);
    }

    private function enableBenchmarkMode(): void
    {
        // Les routes sont enregistrées au démarrage de l'application selon
        // la configuration : il faut donc définir la variable puis relancer
        // l'application pour que les routes publiques soient enregistrées.
        putenv('BENCHMARK_MODE=true');
        $_ENV['BENCHMARK_MODE'] = 'true';
        $_SERVER['BENCHMARK_MODE'] = 'true';

        $this->refreshApplication();

        // La base SQLite en mémoire repart de zéro après le redémarrage.
        $this->artisan('migrate');
    }
}
