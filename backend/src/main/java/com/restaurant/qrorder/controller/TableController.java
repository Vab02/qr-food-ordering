package com.restaurant.qrorder.controller;

import com.restaurant.qrorder.dto.ResolvedTableResponse;
import com.restaurant.qrorder.service.TableService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/tables")
public class TableController {

    private final TableService tableService;

    public TableController(TableService tableService) {
        this.tableService = tableService;
    }

    @GetMapping("/resolve")
    public ResolvedTableResponse resolveTable(@RequestParam String token) {
        return tableService.resolveByToken(token);
    }
}
