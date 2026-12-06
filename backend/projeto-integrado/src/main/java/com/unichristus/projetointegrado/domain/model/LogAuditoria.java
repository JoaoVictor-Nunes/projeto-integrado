package com.unichristus.projetointegrado.domain.model;

import java.time.LocalDateTime;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Uma linha do registro de auditoria: o que aconteceu, com qual registro,
 * quando e quem fez.
 *
 * Os dados do autor são uma CÓPIA do momento (nome e e-mail), e não uma
 * chave estrangeira: assim o log continua legível mesmo que o usuário seja
 * renomeado ou desativado depois. Todas as colunas são "updatable = false":
 * um log nunca é alterado.
 */
@Entity
@Table(
        name = "tb_log_auditoria",
        indexes = {
                @Index(name = "idx_log_data", columnList = "data_hora"),
                @Index(name = "idx_log_tipo_data", columnList = "tipo_evento, data_hora")
        })
@Getter
@Setter
@NoArgsConstructor
public class LogAuditoria {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, updatable = false)
    private LocalDateTime dataHora;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, updatable = false, length = 40)
    private TipoEventoAuditoria tipoEvento;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, updatable = false, length = 20)
    private EntidadeAuditada entidade;

    /** Id do usuário ou material afetado (pode ficar nulo). */
    @Column(updatable = false)
    private Long entidadeId;

    @Column(nullable = false, updatable = false, length = 500)
    private String descricao;

    /** Nulo quando não havia usuário logado (ex.: cadastro público). */
    @Column(updatable = false)
    private Long autorId;

    @Column(updatable = false)
    private String autorNome;

    @Column(updatable = false)
    private String autorEmail;
}