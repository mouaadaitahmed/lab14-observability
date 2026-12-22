USE spring_db;

INSERT INTO categories (name) VALUES ('Électronique'), ('Livres');

INSERT INTO products (name, description, price, stock, category_id) VALUES
  ('Smartphone', 'Smartphone milieu de gamme', 699.99, 25, 1),
  ('Laptop', 'Ordinateur portable', 1199.00, 10, 1),
  ('Roman', 'Roman contemporain', 19.90, 40, 2);
