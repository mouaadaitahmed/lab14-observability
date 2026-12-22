package com.example.shop.config;

import com.example.shop.entity.Category;
import com.example.shop.entity.Product;
import com.example.shop.entity.User;
import com.example.shop.repository.CategoryRepository;
import com.example.shop.repository.ProductRepository;
import com.example.shop.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class DataInitializer {

    @Bean
    public CommandLineRunner seedData(UserRepository userRepo, CategoryRepository categoryRepo,
                                      ProductRepository productRepo, PasswordEncoder encoder,
                                      @Value("${app.seed.enabled:true}") boolean seedEnabled,
                                      @Value("${app.admin.username:admin}") String adminUsername,
                                      @Value("${app.admin.email:admin@example.com}") String adminEmail,
                                      @Value("${app.admin.password:Admin123!}") String adminPassword) {
        return args -> {
            if (!seedEnabled) {
                return;
            }
            if (userRepo.findByUsername(adminUsername).isEmpty()) {
                User admin = new User();
                admin.setUsername(adminUsername);
                admin.setEmail(adminEmail);
                admin.setPassword(encoder.encode(adminPassword));
                admin.setRole("ADMIN");
                userRepo.save(admin);
            }
            if (categoryRepo.count() == 0) {
                Category informatique = new Category();
                informatique.setName("Informatique");
                informatique = categoryRepo.save(informatique);
                Category maison = new Category();
                maison.setName("Maison");
                maison = categoryRepo.save(maison);
                Product laptop = new Product();
                laptop.setName("Laptop Dell XPS 15");
                laptop.setDescription("Ordinateur portable haut de gamme");
                laptop.setPrice(14999.0);
                laptop.setStock(10);
                laptop.setCategory(informatique);
                productRepo.save(laptop);
                Product bureau = new Product();
                bureau.setName("Bureau Ergonomique");
                bureau.setDescription("Bureau réglable en hauteur");
                bureau.setPrice(2499.0);
                bureau.setStock(15);
                bureau.setCategory(maison);
                productRepo.save(bureau);
            }
        };
    }
}
