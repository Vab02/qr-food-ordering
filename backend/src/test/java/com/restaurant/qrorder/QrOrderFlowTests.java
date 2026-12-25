package com.restaurant.qrorder;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.not;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.httpBasic;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.restaurant.qrorder.repository.FoodItemRepository;
import com.restaurant.qrorder.repository.OrderRepository;
import com.restaurant.qrorder.repository.RestaurantTableRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class QrOrderFlowTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private RestaurantTableRepository tableRepository;

    @Autowired
    private FoodItemRepository foodItemRepository;

    @BeforeEach
    void cleanDatabase() {
        orderRepository.deleteAll();
        tableRepository.deleteAll();
        foodItemRepository.deleteAll();
    }

    @Test
    void roleBasedSecurityEnforced() throws Exception {
        mockMvc.perform(get("/api/menu"))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/admin/menu"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/kitchen/orders"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/admin/menu")
                        .with(httpBasic("kitchen", "test-kitchen-pass")))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/kitchen/orders")
                        .with(httpBasic("kitchen", "test-kitchen-pass")))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/admin/menu")
                        .with(httpBasic("admin", "test-admin-pass")))
                .andExpect(status().isOk());
    }

    @Test
    void menuValidationRejectsInvalidInput() throws Exception {
        mockMvc.perform(post("/api/admin/menu")
                        .with(httpBasic("admin", "test-admin-pass"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"","category":"Mains","price":-2.50}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.name").exists())
                .andExpect(jsonPath("$.errors.price").exists());
    }

    @Test
    void fullOrderingSnapshotsPriceAndKitchenUpdatesStatus() throws Exception {
        // 1. Admin creates a food item
        MvcResult itemResult = mockMvc.perform(post("/api/admin/menu")
                        .with(httpBasic("admin", "test-admin-pass"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Margherita Pizza","description":"Fresh basil","category":"Mains","price":10.50}
                                """))
                .andExpect(status().isCreated())
                .andReturn();
        long pizzaId = readJson(itemResult).get("id").asLong();

        // 2. Admin creates an unavailable item -> hidden from customer menu
        MvcResult unavailableResult = mockMvc.perform(post("/api/admin/menu")
                        .with(httpBasic("admin", "test-admin-pass"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Sold Out Soup","category":"Starters","price":6.00,"available":false}
                                """))
                .andExpect(status().isCreated())
                .andReturn();
        long soupId = readJson(unavailableResult).get("id").asLong();

        mockMvc.perform(get("/api/menu"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].name", is("Margherita Pizza")));

        // 3. Admin creates table 5 -> receives random QR token (not "5") and valid PNG QR
        MvcResult tableResult = mockMvc.perform(post("/api/admin/tables")
                        .with(httpBasic("admin", "test-admin-pass"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"tableNumber":5}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.qrToken", not("5")))
                .andExpect(jsonPath("$.qrUrl", containsString("/menu?token=")))
                .andReturn();
        JsonNode tableJson = readJson(tableResult);
        long tableId = tableJson.get("id").asLong();
        String qrToken = tableJson.get("qrToken").asText();

        mockMvc.perform(get("/api/tables/resolve").param("token", qrToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.tableNumber", is(5)));

        mockMvc.perform(get("/api/tables/resolve").param("token", "fake-token"))
                .andExpect(status().isNotFound());

        MvcResult qrResult = mockMvc.perform(get("/api/admin/tables/{id}/qr", tableId)
                        .with(httpBasic("admin", "test-admin-pass")))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_PNG))
                .andReturn();
        byte[] png = qrResult.getResponse().getContentAsByteArray();
        assertTrue(png.length > 100);
        // Verify PNG magic header bytes: 0x89 'P' 'N' 'G'
        assertEquals((byte) 0x89, png[0]);
        assertEquals((byte) 'P', png[1]);
        assertEquals((byte) 'N', png[2]);
        assertEquals((byte) 'G', png[3]);

        // 4. Customer cannot order unavailable item
        mockMvc.perform(post("/api/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"qrToken":"%s","items":[{"foodItemId":%d,"quantity":1}]}
                                """.formatted(qrToken, soupId)))
                .andExpect(status().isBadRequest());

        // 5. Customer places order (even sending a fake client price, server ignores it & merges duplicates)
        MvcResult orderResult = mockMvc.perform(post("/api/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "qrToken":"%s",
                                  "notes":"Extra crispy",
                                  "items":[
                                    {"foodItemId":%d,"quantity":1,"price":0.01},
                                    {"foodItemId":%d,"quantity":2}
                                  ]
                                }
                                """.formatted(qrToken, pizzaId, pizzaId)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status", is("PLACED")))
                .andExpect(jsonPath("$.tableNumber", is(5)))
                .andExpect(jsonPath("$.totalAmount", is(31.50)))
                .andExpect(jsonPath("$.items", hasSize(1)))
                .andExpect(jsonPath("$.items[0].quantity", is(3)))
                .andExpect(jsonPath("$.items[0].unitPrice", is(10.50)))
                .andReturn();
        JsonNode orderJson = readJson(orderResult);
        long orderId = orderJson.get("id").asLong();
        String trackingToken = orderJson.get("trackingToken").asText();

        // 6. Admin changes price and deletes the menu item -> existing receipt snapshot MUST stay unchanged
        mockMvc.perform(put("/api/admin/menu/{id}", pizzaId)
                        .with(httpBasic("admin", "test-admin-pass"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Renamed Pizza","category":"Mains","price":99.00,"available":true}
                                """))
                .andExpect(status().isOk());

        mockMvc.perform(delete("/api/admin/menu/{id}", pizzaId)
                        .with(httpBasic("admin", "test-admin-pass")))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/orders/track/{token}", trackingToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalAmount", is(31.50)))
                .andExpect(jsonPath("$.items[0].itemName", is("Margherita Pizza")))
                .andExpect(jsonPath("$.items[0].unitPrice", is(10.50)));

        // 7. Kitchen sees active order and updates PLACED -> PREPARING -> SERVED
        mockMvc.perform(get("/api/kitchen/orders")
                        .with(httpBasic("kitchen", "test-kitchen-pass")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].tableNumber", is(5)));

        mockMvc.perform(patch("/api/kitchen/orders/{id}/status", orderId)
                        .with(httpBasic("kitchen", "test-kitchen-pass"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"status":"PREPARING"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("PREPARING")));

        mockMvc.perform(patch("/api/kitchen/orders/{id}/status", orderId)
                        .with(httpBasic("kitchen", "test-kitchen-pass"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"status":"SERVED"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("SERVED")));

        // Served orders leave active queue and cannot be changed back
        mockMvc.perform(get("/api/kitchen/orders")
                        .with(httpBasic("kitchen", "test-kitchen-pass")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));

        mockMvc.perform(patch("/api/kitchen/orders/{id}/status", orderId)
                        .with(httpBasic("kitchen", "test-kitchen-pass"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"status":"PREPARING"}
                                """))
                .andExpect(status().isBadRequest());
    }

    private JsonNode readJson(MvcResult result) throws Exception {
        return objectMapper.readTree(result.getResponse().getContentAsString());
    }
}
