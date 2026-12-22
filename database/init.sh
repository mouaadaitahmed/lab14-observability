#!/bin/bash
set -e
mysql -uroot -p"$MYSQL_ROOT_PASSWORD" <<SQL
CREATE DATABASE IF NOT EXISTS spring_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS product_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS ecommerce CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS 'spring'@'%' IDENTIFIED BY '${SPRING_DB_PASSWORD:-springpass}';
CREATE USER IF NOT EXISTS 'express'@'%' IDENTIFIED BY '${EXPRESS_DB_PASSWORD:-expresspass}';
CREATE USER IF NOT EXISTS 'laravel'@'%' IDENTIFIED BY '${LARAVEL_DB_PASSWORD:-laravelpass}';
GRANT ALL PRIVILEGES ON spring_db.* TO 'spring'@'%';
GRANT ALL PRIVILEGES ON product_db.* TO 'express'@'%';
GRANT ALL PRIVILEGES ON ecommerce.* TO 'laravel'@'%';
FLUSH PRIVILEGES;
SQL
