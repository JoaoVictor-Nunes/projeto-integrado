package com.unichristus.projetointegrado.domain.dto;

import java.time.LocalDateTime;

import com.unichristus.projetointegrado.domain.model.EntidadeAuditada;
import com.unichristus.projetointegrado.domain.model.TipoEventoAuditoria;

public record LogAuditoriaResponseDTO(
        Long id,
        LocalDateTime dataHora,
        TipoEventoAuditoria tipoEvento,
        EntidadeAuditada entidade,
        Long entidadeId,
        String descricao,
        Long autorId,
        String autorNome,
        String autorEmail) {
}