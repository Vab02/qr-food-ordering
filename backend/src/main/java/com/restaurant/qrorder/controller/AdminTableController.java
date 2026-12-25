package com.restaurant.qrorder.controller;

import com.restaurant.qrorder.dto.CreateTableRequest;
import com.restaurant.qrorder.dto.TableResponse;
import com.restaurant.qrorder.entity.RestaurantTable;
import com.restaurant.qrorder.service.TableService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/tables")
public class AdminTableController {

    private final TableService tableService;

    public AdminTableController(TableService tableService) {
        this.tableService = tableService;
    }

    @GetMapping
    public List<TableResponse> getAllTables() {
        return tableService.getAllTables();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public TableResponse createTable(@Valid @RequestBody CreateTableRequest request) {
        return tableService.createTable(request);
    }

    @GetMapping(value = "/{id}/qr", produces = MediaType.IMAGE_PNG_VALUE)
    public ResponseEntity<byte[]> downloadQrCode(@PathVariable Long id) {
        RestaurantTable table = tableService.getTableById(id);
        byte[] pngBytes = tableService.generateTableQrPng(id);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.IMAGE_PNG);
        headers.setContentDisposition(ContentDisposition.attachment()
                .filename("table-" + table.getTableNumber() + "-qr.png")
                .build());

        return ResponseEntity.ok()
                .headers(headers)
                .body(pngBytes);
    }
}
