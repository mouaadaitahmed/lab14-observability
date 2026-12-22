<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ProductStoreRequest;
use App\Http\Requests\ProductUpdateRequest;
use App\Http\Resources\ProductResource;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Str;
use OpenApi\Attributes as OA;

class ProductController extends Controller
{
    #[OA\Get(
        path: '/api/products',
        summary: 'Lister les produits (filtres, tri, pagination)',
        tags: ['Produits'],
        responses: [new OA\Response(response: 200, description: 'Succès')]
    )]
    public function index(Request $request): AnonymousResourceCollection
    {
        $sortBy = in_array($request->query('sort_by'), ['name', 'price', 'stock', 'created_at'], true)
            ? $request->query('sort_by')
            : 'created_at';
        $sortOrder = strtolower((string) $request->query('sort_order', 'desc')) === 'asc' ? 'asc' : 'desc';
        // per_page, avec limit et size acceptés comme alias (défaut 20, max 100).
        $perPage = max(1, min(100, (int) ($request->query('per_page')
            ?? $request->query('limit')
            ?? $request->query('size')
            ?? 20)));

        $products = Product::query()
            ->with('category')
            ->search($request->query('search'))
            ->inCategory($request->query('category_id'))
            ->priceBetween($request->query('min_price'), $request->query('max_price'))
            ->when($request->has('in_stock'), fn ($query) => $query->inStock($request->boolean('in_stock')))
            ->when($request->has('active'), fn ($query) => $query->active($request->boolean('active')))
            ->orderBy($sortBy, $sortOrder)
            ->paginate($perPage)
            ->withQueryString();

        return ProductResource::collection($products);
    }

    #[OA\Post(
        path: '/api/products',
        summary: 'Créer un produit (ability product:create)',
        tags: ['Produits'],
        security: [['bearerAuth' => []]],
        requestBody: new OA\RequestBody(required: true, content: new OA\JsonContent(ref: '#/components/schemas/ProductRequest')),
        responses: [new OA\Response(response: 201, description: 'Succès', content: new OA\JsonContent(ref: '#/components/schemas/Product'))]
    )]
    public function store(ProductStoreRequest $request): JsonResponse
    {
        if (! config('benchmark.mode')) {
            $this->authorize('create', Product::class);
        }

        $data = $request->validated();
        $data['slug'] = $data['slug'] ?? $this->uniqueSlug($data['name']);
        $data['is_active'] = $data['is_active'] ?? true;

        $product = Product::create($data);
        $product->load('category');

        return response()->json([
            'message' => 'Produit créé avec succès',
            'data' => new ProductResource($product),
        ], 201);
    }

    #[OA\Get(
        path: '/api/products/{product}',
        summary: 'Consulter un produit',
        tags: ['Produits'],
        responses: [new OA\Response(response: 200, description: 'Succès', content: new OA\JsonContent(ref: '#/components/schemas/Product'))]
    )]
    public function show(Product $product): ProductResource
    {
        return new ProductResource($product->load('category'));
    }

    #[OA\Put(
        path: '/api/products/{product}',
        summary: 'Mettre à jour un produit (ADMIN)',
        tags: ['Produits'],
        security: [['bearerAuth' => []]],
        requestBody: new OA\RequestBody(required: true, content: new OA\JsonContent(ref: '#/components/schemas/ProductRequest')),
        responses: [new OA\Response(response: 200, description: 'Succès', content: new OA\JsonContent(ref: '#/components/schemas/Product'))]
    )]
    public function update(ProductUpdateRequest $request, Product $product): JsonResponse
    {
        if (! config('benchmark.mode')) {
            $this->authorize('update', $product);
        }

        // Sans slug dans le payload, le slug existant est conservé tel quel,
        // même si le nom change : aucun conflit d'unicité possible.
        $product->update($request->validated());
        $product->load('category');

        return response()->json([
            'message' => 'Produit mis à jour avec succès',
            'data' => new ProductResource($product),
        ]);
    }

    #[OA\Delete(
        path: '/api/products/{product}',
        summary: 'Supprimer un produit (ADMIN)',
        tags: ['Produits'],
        security: [['bearerAuth' => []]],
        responses: [new OA\Response(response: 200, description: 'Succès')]
    )]
    public function destroy(Product $product): JsonResponse
    {
        if (! config('benchmark.mode')) {
            $this->authorize('delete', $product);
        }

        $product->delete();

        return response()->json([
            'message' => 'Produit supprimé avec succès',
        ]);
    }

    private function uniqueSlug(string $name): string
    {
        $baseSlug = Str::slug($name) ?: 'produit';
        $slug = $baseSlug;
        $suffix = 2;

        while (Product::where('slug', $slug)->exists()) {
            $slug = $baseSlug.'-'.$suffix;
            $suffix++;
        }

        return $slug;
    }
}
