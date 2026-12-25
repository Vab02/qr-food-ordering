package com.restaurant.qrorder.service;

import com.restaurant.qrorder.dto.CreateTableRequest;
import com.restaurant.qrorder.dto.ResolvedTableResponse;
import com.restaurant.qrorder.dto.TableResponse;
import com.restaurant.qrorder.entity.RestaurantTable;
import com.restaurant.qrorder.exception.BadRequestException;
import com.restaurant.qrorder.exception.ResourceNotFoundException;
import com.restaurant.qrorder.repository.RestaurantTableRepository;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TableService {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();
    private static final int TOKEN_BYTES = 24;

    private final RestaurantTableRepository tableRepository;
    private final QrCodeService qrCodeService;
    private final String frontendBaseUrl;

    public TableService(
            RestaurantTableRepository tableRepository,
            QrCodeService qrCodeService,
            @Value("${app.frontend-url}") String frontendBaseUrl) {
        this.tableRepository = tableRepository;
        this.qrCodeService = qrCodeService;
        this.frontendBaseUrl = stripTrailingSlash(frontendBaseUrl);
    }

    @Transactional
    public TableResponse createTable(CreateTableRequest request) {
        Integer tableNumber = request.tableNumber();
        if (tableRepository.existsByTableNumber(tableNumber)) {
            throw new BadRequestException("Table number " + tableNumber + " already exists");
        }

        String token = generateUniqueToken();
        RestaurantTable saved = tableRepository.save(new RestaurantTable(tableNumber, token));
        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<TableResponse> getAllTables() {
        return tableRepository.findAllByOrderByTableNumberAsc()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public RestaurantTable getTableById(Long id) {
        return tableRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Table not found with id: " + id));
    }

    @Transactional(readOnly = true)
    public byte[] generateTableQrPng(Long id) {
        RestaurantTable table = getTableById(id);
        return qrCodeService.generateQrPng(buildQrUrl(table.getQrToken()));
    }

    @Transactional(readOnly = true)
    public ResolvedTableResponse resolveByToken(String token) {
        if (token == null || token.isBlank()) {
            throw new BadRequestException("QR token is required");
        }
        RestaurantTable table = tableRepository.findByQrToken(token.trim())
                .orElseThrow(() -> new ResourceNotFoundException("Invalid table QR code"));
        return new ResolvedTableResponse(table.getTableNumber());
    }

    private String generateUniqueToken() {
        String token;
        do {
            byte[] bytes = new byte[TOKEN_BYTES];
            SECURE_RANDOM.nextBytes(bytes);
            token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        } while (tableRepository.existsByQrToken(token));
        return token;
    }

    private TableResponse toResponse(RestaurantTable table) {
        return new TableResponse(
                table.getId(),
                table.getTableNumber(),
                table.getQrToken(),
                buildQrUrl(table.getQrToken()),
                "/api/admin/tables/" + table.getId() + "/qr",
                table.getCreatedAt()
        );
    }

    private String buildQrUrl(String qrToken) {
        return frontendBaseUrl + "/menu?token=" + qrToken;
    }

    private String stripTrailingSlash(String url) {
        if (url != null && url.endsWith("/")) {
            return url.substring(0, url.length() - 1);
        }
        return url;
    }
}
