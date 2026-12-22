FROM php:8.6-fpm-alpine
RUN apk add --no-cache bash git unzip libzip-dev icu-dev oniguruma-dev libpng-dev \
    && docker-php-ext-install pdo_mysql bcmath zip intl gd opcache
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer
WORKDIR /var/www/html
COPY composer.json composer.lock ./
RUN composer install --no-dev --no-scripts --no-autoloader --prefer-dist
COPY . .
RUN composer dump-autoload --optimize \
    && mkdir -p storage/api-docs storage/framework/cache storage/framework/sessions storage/framework/views storage/logs bootstrap/cache \
    && chown -R www-data:www-data storage bootstrap/cache \
    && chmod +x docker/entrypoint.sh
USER www-data
EXPOSE 9000
HEALTHCHECK --interval=15s --timeout=5s --retries=5 \
  CMD php -r 'exit(@fsockopen("127.0.0.1", 9000) ? 0 : 1);'
ENTRYPOINT ["docker/entrypoint.sh"]
CMD ["php-fpm"]
