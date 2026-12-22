USE product_db;

INSERT INTO users (username, email, password, role) VALUES
  ('admin', 'admin@example.com', '$2b$10$mHRaEm9qSBfis5SDH0WoquCV4Tfgk4spYxXliJvPuVP13cgnjmNG.', 'admin')
ON DUPLICATE KEY UPDATE
  username = VALUES(username),
  password = VALUES(password),
  role = VALUES(role);

INSERT INTO categories (id, name, description) VALUES
  (1, 'Électronique', 'Produits électroniques et informatiques'),
  (2, 'Mobilier', 'Meubles et équipement de bureau'),
  (3, 'Vêtements', 'Vêtements et accessoires'),
  (4, 'Sport', 'Articles de sport'),
  (5, 'Livres', 'Livres et documentation')
ON DUPLICATE KEY UPDATE
  name = VALUES(name),
  description = VALUES(description);

DELETE FROM products WHERE name IN (
  'Laptop Dell XPS 15',
  'iPhone 15 Pro',
  'Bureau Ergonomique',
  'Chaise Gaming',
  'T-shirt Premium',
  'Ballon de Football',
  'Livre Node.js',
  'Casque Audio'
);

INSERT INTO products (name, description, price, stock, category_id) VALUES
  ('Laptop Dell XPS 15', 'Ordinateur portable Dell XPS 15 pouces', 1299.99, 10, 1),
  ('iPhone 15 Pro', 'Smartphone Apple iPhone 15 Pro', 999.99, 25, 1),
  ('Bureau Ergonomique', 'Bureau réglable en hauteur', 299.99, 5, 2),
  ('Chaise Gaming', 'Chaise de bureau gaming confortable', 199.99, 15, 2),
  ('T-shirt Premium', 'T-shirt en coton premium', 29.99, 100, 3),
  ('Ballon de Football', 'Ballon de football taille 5', 39.99, 50, 4),
  ('Livre Node.js', 'Livre sur le développement backend avec Node.js', 49.99, 30, 5),
  ('Casque Audio', 'Casque audio sans fil avec réduction de bruit', 149.99, 40, 1);
