#!/usr/bin/env python3
"""Génère le jeu de données identique (5 catégories, 1000 produits) pour les 3 bases."""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "database" / "benchmark"
CATEGORIES = [
    (1, "Électronique", "electronique", "Produits électroniques et informatiques"),
    (2, "Mobilier", "mobilier", "Meubles et équipement de bureau"),
    (3, "Vêtements", "vetements", "Vêtements et accessoires"),
    (4, "Sport", "sport", "Articles de sport"),
    (5, "Livres", "livres", "Livres et documentation"),
]


def product(i):
    return {
        "id": i,
        "name": f"Produit {i:04d}",
        "slug": f"produit-{i:04d}",
        "description": f"Description du produit {i:04d}",
        "price": f"{9.99 + ((i * 37) % 500):.2f}",
        "stock": (i * 13) % 200,
        "category_id": ((i - 1) % 5) + 1,
    }


def esc(value):
    return value.replace("'", "''")


def chunks(rows, size=100):
    for start in range(0, len(rows), size):
        yield rows[start:start + size]


def write_spring(products):
    lines = [
        "-- Jeu de données benchmark : 5 catégories, 1000 produits (base spring_db).",
        "USE spring_db;",
        "SET FOREIGN_KEY_CHECKS = 0;",
        "DELETE FROM products;",
        "DELETE FROM categories;",
        "SET FOREIGN_KEY_CHECKS = 1;",
        "INSERT INTO categories (id, name) VALUES",
        ",\n".join(f"  ({cid}, '{esc(name)}')" for cid, name, _, _ in CATEGORIES) + ";",
    ]
    for group in chunks(products):
        values = ",\n".join(
            "  ({id}, '{name}', '{description}', {price}, {stock}, {category_id})".format(
                **{**p, "name": esc(p["name"]), "description": esc(p["description"])}
            )
            for p in group
        )
        lines.append(
            "INSERT INTO products (id, name, description, price, stock, category_id) VALUES\n"
            + values + ";"
        )
    return "\n".join(lines) + "\n"


def write_express(products):
    lines = [
        "-- Jeu de données benchmark : 5 catégories, 1000 produits (base product_db).",
        "USE product_db;",
        "SET FOREIGN_KEY_CHECKS = 0;",
        "DELETE FROM products;",
        "DELETE FROM categories;",
        "SET FOREIGN_KEY_CHECKS = 1;",
        "INSERT INTO categories (id, name, description) VALUES",
        ",\n".join(
            f"  ({cid}, '{esc(name)}', '{esc(desc)}')"
            for cid, name, _, desc in CATEGORIES
        ) + ";",
    ]
    for group in chunks(products):
        values = ",\n".join(
            "  ({id}, '{name}', '{description}', {price}, {stock}, {category_id})".format(
                **{**p, "name": esc(p["name"]), "description": esc(p["description"])}
            )
            for p in group
        )
        lines.append(
            "INSERT INTO products (id, name, description, price, stock, category_id) VALUES\n"
            + values + ";"
        )
    return "\n".join(lines) + "\n"


def write_laravel(products):
    lines = [
        "-- Jeu de données benchmark : 5 catégories, 1000 produits (base ecommerce).",
        "USE ecommerce;",
        "SET FOREIGN_KEY_CHECKS = 0;",
        "DELETE FROM order_items;",
        "DELETE FROM orders;",
        "DELETE FROM products;",
        "DELETE FROM categories;",
        "SET FOREIGN_KEY_CHECKS = 1;",
        "INSERT INTO categories (id, name, slug, description, created_at, updated_at) VALUES",
        ",\n".join(
            f"  ({cid}, '{esc(name)}', '{slug}', '{esc(desc)}', NOW(), NOW())"
            for cid, name, slug, desc in CATEGORIES
        ) + ";",
    ]
    for group in chunks(products):
        values = ",\n".join(
            "  ({id}, {category_id}, '{name}', '{slug}', '{description}', {price}, {stock}, 1, NOW(), NOW())".format(
                **{**p, "name": esc(p["name"]), "description": esc(p["description"])}
            )
            for p in group
        )
        lines.append(
            "INSERT INTO products (id, category_id, name, slug, description, price, stock, is_active, created_at, updated_at) VALUES\n"
            + values + ";"
        )
    return "\n".join(lines) + "\n"


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    products = [product(i) for i in range(1, 1001)]
    (OUT / "spring.sql").write_text(write_spring(products), encoding="utf-8")
    (OUT / "express.sql").write_text(write_express(products), encoding="utf-8")
    (OUT / "laravel.sql").write_text(write_laravel(products), encoding="utf-8")
    csv = ROOT / "jmeter" / "data" / "product-ids.csv"
    csv.parent.mkdir(parents=True, exist_ok=True)
    csv.write_text(
        "product_id,product_name\n"
        + "\n".join(f"{p['id']},{p['name']}" for p in products)
        + "\n",
        encoding="utf-8",
    )
    print("5 catégories, 1000 produits écrits dans database/benchmark/ et jmeter/data/")


if __name__ == "__main__":
    main()
