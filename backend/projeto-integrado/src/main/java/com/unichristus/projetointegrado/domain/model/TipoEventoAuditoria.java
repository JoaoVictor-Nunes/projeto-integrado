package com.unichristus.projetointegrado.domain.model;

/**
 * Eventos que geram log. Cada evento já sabe a qual entidade pertence, então
 * quem registra só informa o evento e o id.
 *
 * Para auditar algo novo (ex.: disciplinas), basta acrescentar um valor aqui
 * e chamar AuditoriaService.registrar no ponto certo.
 */
public enum TipoEventoAuditoria {
    USUARIO_CRIADO(EntidadeAuditada.USUARIO),
    USUARIO_ATUALIZADO(EntidadeAuditada.USUARIO),
    USUARIO_DESATIVADO(EntidadeAuditada.USUARIO),
    PERFIL_ALTERADO(EntidadeAuditada.USUARIO),
    MATERIAL_CRIADO(EntidadeAuditada.MATERIAL),
    MATERIAL_ATUALIZADO(EntidadeAuditada.MATERIAL),
    MATERIAL_EXCLUIDO(EntidadeAuditada.MATERIAL);

    private final EntidadeAuditada entidade;

    TipoEventoAuditoria(EntidadeAuditada entidade) {
        this.entidade = entidade;
    }

    public EntidadeAuditada getEntidade() {
        return entidade;
    }
}