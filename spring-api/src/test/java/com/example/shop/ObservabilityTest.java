package com.example.shop;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.actuate.observability.AutoConfigureObservability;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@AutoConfigureObservability
class ObservabilityTest {

    @Autowired
    private MockMvc mockMvc;

    private final ObjectMapper mapper = new ObjectMapper();

    private String loginAdmin() throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"admin\",\"password\":\"Admin123!\"}"))
                .andExpect(status().isOk())
                .andReturn();
        return mapper.readTree(result.getResponse().getContentAsString()).get("token").asText();
    }

    @Test
    void actuatorHealthAndInfoArePublicWithoutDetails() throws Exception {
        MvcResult health = mockMvc.perform(get("/actuator/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"))
                .andReturn();
        assertFalse(health.getResponse().getContentAsString().contains("details"));
        mockMvc.perform(get("/actuator/info"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.app.name").value("spring-api"));
        mockMvc.perform(get("/health"))
                .andExpect(status().isOk());
    }

    @Test
    void prometheusEndpointExposesJvmHttpAndProductMetrics() throws Exception {
        String token = loginAdmin();
        mockMvc.perform(get("/api/products")
                        .header("Authorization", "Bearer " + token)
                        .header("X-Request-Id", "test-request-123"))
                .andExpect(status().isOk())
                .andExpect(header().string("X-Request-Id", "test-request-123"));

        MvcResult metrics = mockMvc.perform(get("/actuator/prometheus"))
                .andExpect(status().isOk())
                .andReturn();
        String body = metrics.getResponse().getContentAsString();
        assertTrue(body.contains("jvm_memory_used_bytes"), body);
        assertTrue(body.contains("http_server_requests"), body);
        assertTrue(body.contains("product_operations_total"), body);
        assertTrue(body.contains("product_operation_duration_seconds"), body);
        assertTrue(body.contains("operation=\"list\""), body);
        assertTrue(body.contains("application=\"spring-api\""), body);
    }

    @Test
    void envEndpointIsNotExposed() throws Exception {
        int anonymousStatus = mockMvc.perform(get("/actuator/env"))
                .andReturn().getResponse().getStatus();
        assertTrue(anonymousStatus == 401 || anonymousStatus == 404,
                "statut anonyme inattendu : " + anonymousStatus);
        String token = loginAdmin();
        mockMvc.perform(get("/actuator/env").header("Authorization", "Bearer " + token))
                .andExpect(status().isNotFound());
    }

    @Test
    void requestIdIsGeneratedWhenAbsent() throws Exception {
        MvcResult result = mockMvc.perform(get("/health"))
                .andExpect(status().isOk())
                .andReturn();
        String requestId = result.getResponse().getHeader("X-Request-Id");
        assertNotNull(requestId);
        assertFalse(requestId.isBlank());
    }
}
