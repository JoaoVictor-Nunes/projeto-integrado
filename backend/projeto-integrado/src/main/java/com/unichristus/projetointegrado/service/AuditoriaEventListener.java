package com.unichristus.projetointegrado.service;

import com.unichristus.projetointegrado.domain.model.LogAuditoria;
import com.unichristus.projetointegrado.repository.LogAuditoriaRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

/**
 * Grava o log DEPOIS que a operação original foi confirmada no banco.
 *
 * - Se a operação falhar e der rollback, o evento é descartado: o log nunca
 *   registra algo que não aconteceu.
 * - Se não houver transação em andamento (fallbackExecution), grava na hora.
 * - REQUIRES_NEW: depois do commit a transação original já acabou, então a
 *   gravação do log precisa da sua própria.
 * - Qualquer falha aqui é só registrada no log da aplicação: um problema na
 *   auditoria nunca deve desfazer nem quebrar a ação do usuário.
 */
@Component
public class AuditoriaEventListener {

    private static final Logger log = LoggerFactory.getLogger(AuditoriaEventListener.class);

    private final LogAuditoriaRepository repository;

    public AuditoriaEventListener(LogAuditoriaRepository repository) {
        this.repository = repository;
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void gravar(EventoAuditoria evento) {
        try {
            LogAuditoria registro = new LogAuditoria();
            registro.setDataHora(evento.dataHora());
            registro.setTipoEvento(evento.tipo());
            registro.setEntidade(evento.tipo().getEntidade());
            registro.setEntidadeId(evento.entidadeId());
            registro.setDescricao(evento.descricao());
            registro.setAutorId(evento.autorId());
            registro.setAutorNome(evento.autorNome());
            registro.setAutorEmail(evento.autorEmail());
            repository.save(registro);
        } catch (RuntimeException ex) {
            log.error("Falha ao gravar log de auditoria: tipo={}, id={}", evento.tipo(), evento.entidadeId(), ex);
        }
    }
}