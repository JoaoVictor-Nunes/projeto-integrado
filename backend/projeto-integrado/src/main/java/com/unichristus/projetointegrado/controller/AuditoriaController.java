package com.unichristus.projetointegrado.controller;

import java.time.LocalDate;

import com.unichristus.projetointegrado.domain.dto.LogAuditoriaResponseDTO;
import com.unichristus.projetointegrado.domain.model.EntidadeAuditada;
import com.unichristus.projetointegrado.domain.model.TipoEventoAuditoria;
import com.unichristus.projetointegrado.service.AuditoriaService;
import org.springframework.data.web.PagedModel;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Consulta dos logs da aplicação. Somente leitura: não existe endpoint para
 * alterar ou apagar logs. Restrito a ADMINISTRADOR no SecurityConfig
 * (ver snippets/integracao-auditoria.txt).
 */
@RestController
@RequestMapping("/api/auditoria")
public class AuditoriaController {

    private final AuditoriaService auditoriaService;

    public AuditoriaController(AuditoriaService auditoriaService) {
        this.auditoriaService = auditoriaService;
    }

    /**
     * GET /api/auditoria?tipo=&entidade=&inicio=2026-11-01&fim=2026-11-30&busca=&page=0&size=20
     */
    @GetMapping
    public ResponseEntity<PagedModel<LogAuditoriaResponseDTO>> listar(
            @RequestParam(required = false) TipoEventoAuditoria tipo,
            @RequestParam(required = false) EntidadeAuditada entidade,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate inicio,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fim,
            @RequestParam(required = false) String busca,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        var pagina = auditoriaService.listar(tipo, entidade, inicio, fim, busca, page, size);
        return ResponseEntity.ok(new PagedModel<>(pagina));
    }
}