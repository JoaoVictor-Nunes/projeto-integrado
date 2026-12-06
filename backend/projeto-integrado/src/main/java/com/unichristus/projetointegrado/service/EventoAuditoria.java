package com.unichristus.projetointegrado.service;

import java.time.LocalDateTime;

import com.unichristus.projetointegrado.domain.model.TipoEventoAuditoria;

/** Evento interno publicado por AuditoriaService e gravado após o commit. */
public record EventoAuditoria(
        TipoEventoAuditoria tipo,
        Long entidadeId,
        String descricao,
        Long autorId,
        String autorNome,
        String autorEmail,
        LocalDateTime dataHora) {
}