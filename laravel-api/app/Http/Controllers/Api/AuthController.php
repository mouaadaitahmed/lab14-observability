<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\LoginRequest;
use App\Http\Requests\RegisterRequest;
use App\Http\Resources\UserResource;
use App\Models\Role;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use OpenApi\Attributes as OA;

class AuthController extends Controller
{
    #[OA\Post(
        path: '/api/auth/register',
        summary: 'Inscrire un utilisateur (rôle USER imposé)',
        tags: ['Authentification'],
        requestBody: new OA\RequestBody(required: true, content: new OA\JsonContent(properties: [new OA\Property(property: 'name', type: 'string', example: 'Client Test'), new OA\Property(property: 'email', type: 'string', format: 'email', example: 'client@example.com'), new OA\Property(property: 'password', type: 'string', format: 'password', example: 'Client123!'), new OA\Property(property: 'password_confirmation', type: 'string', format: 'password', example: 'Client123!')])),
        responses: [new OA\Response(response: 201, description: 'Succès', content: new OA\JsonContent(ref: '#/components/schemas/AuthResponse'))]
    )]
    public function register(RegisterRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => Hash::make($validated['password']),
        ]);

        $user->roles()->attach(Role::firstOrCreate(['name' => User::ROLE_USER])->id);
        $user->load('roles');

        return response()->json([
            'success' => true,
            'data' => [
                'user' => new UserResource($user),
                'token' => $user->createToken('api-token', $user->tokenAbilities())->plainTextToken,
            ],
            'message' => 'Inscription réussie',
        ], 201);
    }

    #[OA\Post(
        path: '/api/auth/login',
        summary: 'Se connecter et recevoir un jeton Sanctum',
        tags: ['Authentification'],
        requestBody: new OA\RequestBody(required: true, content: new OA\JsonContent(properties: [new OA\Property(property: 'email', type: 'string', format: 'email', example: 'admin@example.com'), new OA\Property(property: 'password', type: 'string', format: 'password', example: 'Admin123!')])),
        responses: [new OA\Response(response: 200, description: 'Succès', content: new OA\JsonContent(ref: '#/components/schemas/AuthResponse'))]
    )]
    public function login(LoginRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $user = User::where('email', $validated['email'])->first();

        if (! $user || ! Hash::check($validated['password'], $user->password)) {
            return response()->json([
                'success' => false,
                'message' => 'Identifiants incorrects',
            ], 401);
        }

        $user->load('roles');

        return response()->json([
            'success' => true,
            'data' => [
                'user' => new UserResource($user),
                'token' => $user->createToken('api-token', $user->tokenAbilities())->plainTextToken,
            ],
            'message' => 'Connexion réussie',
        ]);
    }

    #[OA\Get(
        path: '/api/auth/me',
        summary: 'Profil de l\'utilisateur connecté',
        tags: ['Authentification'],
        security: [['bearerAuth' => []]],
        responses: [new OA\Response(response: 200, description: 'Succès')]
    )]
    public function me(Request $request): JsonResponse
    {
        return response()->json([
            'success' => true,
            'data' => new UserResource($request->user()->load('roles')),
        ]);
    }

    #[OA\Post(
        path: '/api/auth/logout',
        summary: 'Révoquer le jeton courant',
        tags: ['Authentification'],
        security: [['bearerAuth' => []]],
        responses: [new OA\Response(response: 200, description: 'Succès')]
    )]
    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'success' => true,
            'message' => 'Déconnexion réussie',
        ]);
    }
}
