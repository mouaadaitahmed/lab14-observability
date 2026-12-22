<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\CustomerStoreRequest;
use App\Http\Requests\CustomerUpdateRequest;
use App\Http\Resources\CustomerResource;
use App\Models\Customer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use OpenApi\Attributes as OA;

class CustomerController extends Controller
{
    #[OA\Get(
        path: '/api/customers',
        summary: 'Lister les clients (authentifié)',
        tags: ['Clients'],
        security: [['bearerAuth' => []]],
        responses: [new OA\Response(response: 200, description: 'Succès')]
    )]
    public function index(Request $request): AnonymousResourceCollection
    {
        $sortBy = in_array($request->query('sort_by'), ['name', 'email', 'created_at'], true)
            ? $request->query('sort_by')
            : 'name';
        $sortOrder = strtolower((string) $request->query('sort_order', 'asc')) === 'desc' ? 'desc' : 'asc';
        $perPage = max(1, min(100, (int) $request->query('per_page', 10)));

        $customers = Customer::query()
            ->withCount('orders')
            ->when($request->filled('search'), function ($query) use ($request) {
                $search = $request->query('search');
                $query->where(function ($query) use ($search) {
                    $query->where('name', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%")
                        ->orWhere('phone', 'like', "%{$search}%");
                });
            })
            ->orderBy($sortBy, $sortOrder)
            ->paginate($perPage)
            ->withQueryString();

        return CustomerResource::collection($customers);
    }

    #[OA\Post(
        path: '/api/customers',
        summary: 'Créer un client (authentifié)',
        tags: ['Clients'],
        security: [['bearerAuth' => []]],
        requestBody: new OA\RequestBody(required: true, content: new OA\JsonContent(ref: '#/components/schemas/Customer')),
        responses: [new OA\Response(response: 201, description: 'Succès', content: new OA\JsonContent(ref: '#/components/schemas/Customer'))]
    )]
    public function store(CustomerStoreRequest $request): JsonResponse
    {
        $customer = Customer::create($request->validated());
        $customer->loadCount('orders');

        return response()->json([
            'message' => 'Client créé avec succès',
            'data' => new CustomerResource($customer),
        ], 201);
    }

    #[OA\Get(
        path: '/api/customers/{customer}',
        summary: 'Consulter un client (authentifié)',
        tags: ['Clients'],
        security: [['bearerAuth' => []]],
        responses: [new OA\Response(response: 200, description: 'Succès', content: new OA\JsonContent(ref: '#/components/schemas/Customer'))]
    )]
    public function show(Customer $customer): CustomerResource
    {
        return new CustomerResource($customer->loadCount('orders'));
    }

    #[OA\Put(
        path: '/api/customers/{customer}',
        summary: 'Mettre à jour un client (ADMIN)',
        tags: ['Clients'],
        security: [['bearerAuth' => []]],
        requestBody: new OA\RequestBody(required: true, content: new OA\JsonContent(ref: '#/components/schemas/Customer')),
        responses: [new OA\Response(response: 200, description: 'Succès', content: new OA\JsonContent(ref: '#/components/schemas/Customer'))]
    )]
    public function update(CustomerUpdateRequest $request, Customer $customer): JsonResponse
    {
        $this->authorize('manage-users');

        $customer->update($request->validated());
        $customer->loadCount('orders');

        return response()->json([
            'message' => 'Client mis à jour avec succès',
            'data' => new CustomerResource($customer),
        ]);
    }

    #[OA\Delete(
        path: '/api/customers/{customer}',
        summary: 'Supprimer un client (ADMIN)',
        tags: ['Clients'],
        security: [['bearerAuth' => []]],
        responses: [new OA\Response(response: 200, description: 'Succès')]
    )]
    public function destroy(Customer $customer): JsonResponse
    {
        $this->authorize('manage-users');

        $customer->delete();

        return response()->json([
            'message' => 'Client supprimé avec succès',
        ]);
    }
}
