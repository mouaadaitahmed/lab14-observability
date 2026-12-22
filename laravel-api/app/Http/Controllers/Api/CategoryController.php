<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\CategoryStoreRequest;
use App\Http\Requests\CategoryUpdateRequest;
use App\Http\Resources\CategoryResource;
use App\Models\Category;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Str;
use OpenApi\Attributes as OA;

class CategoryController extends Controller
{
    #[OA\Get(
        path: '/api/categories',
        summary: 'Lister les catégories',
        tags: ['Catégories'],
        responses: [new OA\Response(response: 200, description: 'Succès')]
    )]
    public function index(Request $request): AnonymousResourceCollection
    {
        $sortBy = in_array($request->query('sort_by'), ['name', 'created_at'], true)
            ? $request->query('sort_by')
            : 'name';
        $sortOrder = strtolower((string) $request->query('sort_order', 'asc')) === 'desc' ? 'desc' : 'asc';
        $perPage = max(1, min(100, (int) $request->query('per_page', 10)));

        $categories = Category::query()
            ->withCount('products')
            ->when($request->filled('search'), function ($query) use ($request) {
                $search = $request->query('search');
                $query->where(function ($query) use ($search) {
                    $query->where('name', 'like', "%{$search}%")
                        ->orWhere('slug', 'like', "%{$search}%")
                        ->orWhere('description', 'like', "%{$search}%");
                });
            })
            ->orderBy($sortBy, $sortOrder)
            ->paginate($perPage)
            ->withQueryString();

        return CategoryResource::collection($categories);
    }

    #[OA\Post(
        path: '/api/categories',
        summary: 'Créer une catégorie (authentifié)',
        tags: ['Catégories'],
        security: [['bearerAuth' => []]],
        requestBody: new OA\RequestBody(required: true, content: new OA\JsonContent(ref: '#/components/schemas/CategoryRequest')),
        responses: [new OA\Response(response: 201, description: 'Succès', content: new OA\JsonContent(ref: '#/components/schemas/Category'))]
    )]
    public function store(CategoryStoreRequest $request): JsonResponse
    {
        $this->authorize('create', Category::class);

        $data = $request->validated();
        $data['slug'] = $data['slug'] ?? $this->uniqueSlug($data['name']);

        $category = Category::create($data);
        $category->loadCount('products');

        return response()->json([
            'message' => 'Catégorie créée avec succès',
            'data' => new CategoryResource($category),
        ], 201);
    }

    #[OA\Get(
        path: '/api/categories/{category}',
        summary: 'Consulter une catégorie',
        tags: ['Catégories'],
        responses: [new OA\Response(response: 200, description: 'Succès', content: new OA\JsonContent(ref: '#/components/schemas/Category'))]
    )]
    public function show(Category $category): CategoryResource
    {
        return new CategoryResource($category->loadCount('products'));
    }

    #[OA\Put(
        path: '/api/categories/{category}',
        summary: 'Mettre à jour une catégorie (ADMIN)',
        tags: ['Catégories'],
        security: [['bearerAuth' => []]],
        requestBody: new OA\RequestBody(required: true, content: new OA\JsonContent(ref: '#/components/schemas/CategoryRequest')),
        responses: [new OA\Response(response: 200, description: 'Succès', content: new OA\JsonContent(ref: '#/components/schemas/Category'))]
    )]
    public function update(CategoryUpdateRequest $request, Category $category): JsonResponse
    {
        $this->authorize('update', $category);

        $category->update($request->validated());
        $category->loadCount('products');

        return response()->json([
            'message' => 'Catégorie mise à jour avec succès',
            'data' => new CategoryResource($category),
        ]);
    }

    #[OA\Delete(
        path: '/api/categories/{category}',
        summary: 'Supprimer une catégorie (ADMIN)',
        tags: ['Catégories'],
        security: [['bearerAuth' => []]],
        responses: [new OA\Response(response: 200, description: 'Succès')]
    )]
    public function destroy(Category $category): JsonResponse
    {
        $this->authorize('delete', $category);

        $category->delete();

        return response()->json([
            'message' => 'Catégorie supprimée avec succès',
        ]);
    }

    private function uniqueSlug(string $name): string
    {
        $baseSlug = Str::slug($name) ?: 'categorie';
        $slug = $baseSlug;
        $suffix = 2;

        while (Category::where('slug', $slug)->exists()) {
            $slug = $baseSlug.'-'.$suffix;
            $suffix++;
        }

        return $slug;
    }
}
