package com.example.shop;

import com.example.shop.repository.CategoryRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "app.benchmark-mode=true",
        "spring.datasource.url=jdbc:h2:mem:benchmarkdb;DB_CLOSE_DELAY=-1;MODE=MySQL"
})
@AutoConfigureMockMvc
class BenchmarkModeTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private CategoryRepository categoryRepository;

    private final ObjectMapper mapper = new ObjectMapper();

    @Test
    void productsArePublicButCategoriesStayProtected() throws Exception {
        long categoryId = categoryRepository.findAll().get(0).getId();
        String name = "Produit benchmark " + System.nanoTime();

        mockMvc.perform(get("/api/products?page=1&per_page=20"))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/categories"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));

        MvcResult created = mockMvc.perform(post("/api/products")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"" + name + "\",\"description\":\"Charge\",\"price\":42.0,\"stock\":5,\"category_id\":" + categoryId + "}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.description").value("Charge"))
                .andExpect(jsonPath("$.stock").value(5))
                .andExpect(jsonPath("$.category_id").value(categoryId))
                .andReturn();
        long productId = mapper.readTree(created.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(get("/api/products/" + productId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value(name));

        mockMvc.perform(put("/api/products/" + productId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"" + name + "\",\"description\":\"Charge maj\",\"price\":43.0,\"stock\":9,\"category_id\":" + categoryId + "}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.description").value("Charge maj"))
                .andExpect(jsonPath("$.stock").value(9));

        mockMvc.perform(delete("/api/products/" + productId))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/products/" + productId))
                .andExpect(status().isNotFound());
    }
}
