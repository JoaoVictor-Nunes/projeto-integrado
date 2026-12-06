package com.unichristus.projetointegrado.repository;

import java.time.LocalDateTime;

import com.unichristus.projetointegrado.domain.model.EntidadeAuditada;
import com.unichristus.projetointegrado.domain.model.LogAuditoria;
import com.unichristus.projetointegrado.domain.model.TipoEventoAuditoria;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface LogAuditoriaRepository extends JpaRepository<LogAuditoria, Long> {

    /**
     * Pesquisa os logs com filtros opcionais, do mais recente para o mais antigo.
     * Tipo, entidade e busca podem ser nulos (= sem filtro). O período é sempre
     * informado pelo service (início inclusivo, fim exclusivo), para não depender
     * de parâmetro de data nulo, que o PostgreSQL costuma recusar.
     */
    @Query("""
        select l from LogAuditoria l
        where (:tipo is null or l.tipoEvento = :tipo)
          and (:entidade is null or l.entidade = :entidade)
          and l.dataHora >= :inicio
          and l.dataHora < :fim
          and (cast(:busca as string) is null
               or lower(l.descricao) like lower(concat('%', cast(:busca as string), '%'))
               or lower(l.autorNome) like lower(concat('%', cast(:busca as string), '%'))
               or lower(l.autorEmail) like lower(concat('%', cast(:busca as string), '%')))
        order by l.dataHora desc, l.id desc
        """)
    Page<LogAuditoria> pesquisar(
            @Param("tipo") TipoEventoAuditoria tipo,
            @Param("entidade") EntidadeAuditada entidade,
            @Param("inicio") LocalDateTime inicio,
            @Param("fim") LocalDateTime fim,
            @Param("busca") String busca,
            Pageable pageable
    );
}