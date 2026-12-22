package com.example.shop;

import com.example.shop.repository.UserRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class ApiIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    private final ObjectMapper mapper = new ObjectMapper();

    private String login(String username, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"" + username + "\",\"password\":\"" + password + "\"}"))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode json = mapper.readTree(result.getResponse().getContentAsString());
        return json.get("token").asText();
    }

    @Test
    void openApiDocsArePublic() throws Exception {
        mockMvc.perform(get("/v3/api-docs"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.openapi").value("3.0.1"))
                .andExpect(jsonPath("$.paths['/api/products']").exists())
                .andExpect(jsonPath("$.components.securitySchemes.bearerAuth.scheme").value("bearer"));
    }

    @Test
    void productsRequireAuthentication() throws Exception {
        mockMvc.perform(get("/api/products"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void registerForcesUserRole() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"client1\",\"email\":\"client1@example.com\","
                                + "\"password\":\"Client123!\",\"role\":\"ADMIN\"}"))
                .andExpect(status().isCreated());
        assertEquals("USER", userRepository.findByUsername("client1").orElseThrow().getRole());
        String token = login("client1", "Client123!");
        mockMvc.perform(get("/api/products").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/products")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Produit interdit\",\"description\":\"Interdit\",\"price\":10.0,\"stock\":3,\"category_id\":1}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void adminCanCreateCategoryAndProduct() throws Exception {
        String token = login("admin", "Admin123!");
        MvcResult category = mockMvc.perform(post("/api/categories")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Sport\"}"))
                .andExpect(status().isCreated())
                .andReturn();
        long categoryId = mapper.readTree(category.getResponse().getContentAsString()).get("id").asLong();
        mockMvc.perform(post("/api/products")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Vélo de ville\",\"description\":\"Vélo urbain\",\"price\":3499.0,\"stock\":7,\"category_id\":" + categoryId + "}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("Vélo de ville"))
                .andExpect(jsonPath("$.description").value("Vélo urbain"))
                .andExpect(jsonPath("$.price").value(3499.0))
                .andExpect(jsonPath("$.stock").value(7))
                .andExpect(jsonPath("$.category_id").value(categoryId));
        assertTrue(categoryId > 0);
    }

    @Test
    void healthIsPublic() throws Exception {
        mockMvc.perform(get("/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message").value("API en ligne"));
    }

    @Test
    void categoryIdAliasAcceptedAndStockDefaultsToZero() throws Exception {
        String token = login("admin", "Admin123!");
        mockMvc.perform(post("/api/products")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Produit alias\",\"price\":19.0,\"categoryId\":1}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.stock").value(0))
                .andExpect(jsonPath("$.category_id").value(1));
    }

    @Test
    void paginationUsesPerPageAndOneBasedPage() throws Exception {
        String token = login("admin", "Admin123!");
        mockMvc.perform(get("/api/products?page=1&per_page=1").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(1))
                .andExpect(jsonPath("$.size").value(1))
                .andExpect(jsonPath("$.number").value(0));
        mockMvc.perform(get("/api/products?page=0&size=1").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(1))
                .andExpect(jsonPath("$.number").value(0));
        mockMvc.perform(get("/api/products?page=2&limit=1").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.number").value(1));
    }
}
