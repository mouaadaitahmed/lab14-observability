<?php

namespace App\OpenApi;

use OpenApi\Attributes as OA;

#[OA\Info(
    version: '1.0.0',
    title: 'API E-commerce Laravel',
    description: 'API REST e-commerce sécurisée par Laravel Sanctum : produits, catégories, clients et commandes',
    contact: new OA\Contact(name: 'Mouaad')
)]
#[OA\Server(url: 'http://localhost:8000', description: 'Serveur local / Docker')]
#[OA\SecurityScheme(
    securityScheme: 'bearerAuth',
    type: 'http',
    scheme: 'bearer',
    bearerFormat: 'Sanctum'
)]
#[OA\Tag(name: 'Authentification', description: 'Inscription, connexion et jetons Sanctum')]
#[OA\Tag(name: 'Produits', description: 'Gestion des produits')]
#[OA\Tag(name: 'Catégories', description: 'Gestion des catégories')]
#[OA\Tag(name: 'Clients', description: 'Gestion des clients')]
#[OA\Tag(name: 'Commandes', description: 'Commandes du propriétaire ou de l\'administrateur')]
#[OA\Schema(
    schema: 'Product',
    properties: [
        new OA\Property(property: 'id', type: 'integer', example: 1),
        new OA\Property(property: 'name', type: 'string', example: 'Laptop Dell XPS 15'),
        new OA\Property(property: 'slug', type: 'string', example: 'laptop-dell-xps-15'),
        new OA\Property(property: 'description', type: 'string', nullable: true),
        new OA\Property(property: 'price', type: 'number', example: 14999.0),
        new OA\Property(property: 'stock', type: 'integer', example: 10),
        new OA\Property(property: 'is_active', type: 'boolean', example: true),
        new OA\Property(property: 'category_id', type: 'integer', nullable: true, example: 1),
    ]
)]
#[OA\Schema(
    schema: 'ProductRequest',
    required: ['name', 'price'],
    properties: [
        new OA\Property(property: 'name', type: 'string', example: 'Casque Audio'),
        new OA\Property(property: 'slug', type: 'string', example: 'casque-audio'),
        new OA\Property(property: 'description', type: 'string'),
        new OA\Property(property: 'price', type: 'number', example: 149.99),
        new OA\Property(property: 'stock', type: 'integer', example: 40),
        new OA\Property(property: 'is_active', type: 'boolean', example: true),
        new OA\Property(property: 'category_id', type: 'integer', nullable: true, example: 1),
    ]
)]
#[OA\Schema(
    schema: 'Category',
    properties: [
        new OA\Property(property: 'id', type: 'integer', example: 1),
        new OA\Property(property: 'name', type: 'string', example: 'Informatique'),
        new OA\Property(property: 'slug', type: 'string', example: 'informatique'),
        new OA\Property(property: 'description', type: 'string', nullable: true),
        new OA\Property(property: 'products_count', type: 'integer', example: 7),
    ]
)]
#[OA\Schema(
    schema: 'CategoryRequest',
    required: ['name'],
    properties: [
        new OA\Property(property: 'name', type: 'string', example: 'Sport'),
        new OA\Property(property: 'slug', type: 'string', example: 'sport'),
        new OA\Property(property: 'description', type: 'string'),
    ]
)]
#[OA\Schema(
    schema: 'Customer',
    properties: [
        new OA\Property(property: 'id', type: 'integer', example: 1),
        new OA\Property(property: 'name', type: 'string', example: 'Sara Benali'),
        new OA\Property(property: 'email', type: 'string', format: 'email', example: 'sara@example.com'),
        new OA\Property(property: 'phone', type: 'string', nullable: true),
        new OA\Property(property: 'address', type: 'string', nullable: true),
    ]
)]
#[OA\Schema(
    schema: 'Order',
    properties: [
        new OA\Property(property: 'id', type: 'integer', example: 1),
        new OA\Property(property: 'customer_id', type: 'integer', example: 1),
        new OA\Property(property: 'user_id', type: 'integer', nullable: true, example: 2),
        new OA\Property(property: 'status', type: 'string', enum: ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'], example: 'pending'),
        new OA\Property(property: 'total', type: 'number', example: 299.98),
        new OA\Property(property: 'ordered_at', type: 'string', format: 'date-time'),
    ]
)]
#[OA\Schema(
    schema: 'OrderRequest',
    required: ['customer_id', 'items'],
    properties: [
        new OA\Property(property: 'customer_id', type: 'integer', example: 1),
        new OA\Property(
            property: 'items',
            type: 'array',
            items: new OA\Items(properties: [
                new OA\Property(property: 'product_id', type: 'integer', example: 1),
                new OA\Property(property: 'quantity', type: 'integer', example: 2),
            ])
        ),
    ]
)]
#[OA\Schema(
    schema: 'AuthResponse',
    properties: [
        new OA\Property(property: 'success', type: 'boolean', example: true),
        new OA\Property(property: 'message', type: 'string', example: 'Inscription réussie'),
        new OA\Property(property: 'data', properties: [
            new OA\Property(property: 'user', properties: [
                new OA\Property(property: 'id', type: 'integer', example: 2),
                new OA\Property(property: 'name', type: 'string', example: 'Client Test'),
                new OA\Property(property: 'email', type: 'string', format: 'email', example: 'client@example.com'),
                new OA\Property(property: 'roles', type: 'array', items: new OA\Items(type: 'string'), example: ['USER']),
            ]),
            new OA\Property(property: 'token', type: 'string', example: '1|jeton-sanctum'),
        ]),
    ]
)]
class OpenApiInfo {}
