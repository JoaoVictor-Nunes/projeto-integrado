package com.unichristus.projetointegrado.service;

import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

/**
 * Monta a descrição de "o que mudou" numa edição, listando só os campos que
 * realmente mudaram. Se nada mudou, houve() devolve false e o chamador não
 * grava log (evita registrar um "Salvar" que não alterou nada).
 *
 *   var m = new MudancasAuditoria()
 *           .campo("nome", antes.getNome(), depois.getNome())
 *           .alterado("resumo", antes.getResumo(), depois.getResumo());
 *   if (m.houve()) auditoria.registrar(..., "Material alterado — " + m.texto());
 */
public final class MudancasAuditoria {

    private static final int LIMITE_VALOR = 60;

    private final List<String> itens = new ArrayList<>();

    /** Registra "campo: antes → depois" se o valor mudou. */
    public MudancasAuditoria campo(String nome, Object antes, Object depois) {
        if (!Objects.equals(antes, depois)) {
            itens.add("%s: %s → %s".formatted(nome, mostrar(antes), mostrar(depois)));
        }
        return this;
    }

    /** Registra só "campo alterado", sem os valores (bom para textos longos). */
    public MudancasAuditoria alterado(String nome, Object antes, Object depois) {
        if (!Objects.equals(antes, depois)) {
            itens.add(nome + " alterado");
        }
        return this;
    }

    /** Registra um acontecimento que não é um campo (ex.: "PDF substituído"). */
    public MudancasAuditoria ocorreu(String texto, boolean aconteceu) {
        if (aconteceu) {
            itens.add(texto);
        }
        return this;
    }

    public boolean houve() {
        return !itens.isEmpty();
    }

    public String texto() {
        return String.join("; ", itens);
    }

    private String mostrar(Object valor) {
        if (valor == null || valor.toString().isBlank()) {
            return "(vazio)";
        }
        String texto = valor.toString();
        return texto.length() > LIMITE_VALOR ? texto.substring(0, LIMITE_VALOR) + "…" : texto;
    }
}