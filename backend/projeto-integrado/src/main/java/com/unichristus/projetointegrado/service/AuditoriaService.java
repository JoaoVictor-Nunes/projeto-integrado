package com.unichristus.projetointegrado.service;

import java.time.LocalDate;
import java.time.LocalDateTime;

import com.unichristus.projetointegrado.domain.dto.LogAuditoriaResponseDTO;
import com.unichristus.projetointegrado.domain.model.EntidadeAuditada;
import com.unichristus.projetointegrado.domain.model.LogAuditoria;
import com.unichristus.projetointegrado.domain.model.TipoEventoAuditoria;
import com.unichristus.projetointegrado.domain.model.User;
import com.unichristus.projetointegrado.exception.BusinessRuleException;
import com.unichristus.projetointegrado.repository.LogAuditoriaRepository;
import com.unichristus.projetointegrado.security.UserDetailsImpl;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Registro e consulta do histórico de ações da aplicação (auditoria).
 *
 * Quem registra só chama:
 *   auditoriaService.registrar(TipoEventoAuditoria.MATERIAL_CRIADO, id, "descrição");
 * O autor vem sozinho do usuário logado na requisição.
 */
@Service
public class AuditoriaService {

    private static final Logger log = LoggerFactory.getLogger(AuditoriaService.class);

    private static final int TAMANHO_MAXIMO_DESCRICAO = 500;
    private static final int TAMANHO_MAXIMO_PAGINA = 100;

    // Limites do filtro de período quando só um dos lados é informado.
    private static final LocalDateTime INICIO_PADRAO = LocalDateTime.of(1970, 1, 1, 0, 0);
    private static final LocalDateTime FIM_PADRAO = LocalDateTime.of(9999, 12, 31, 0, 0);

    private final ApplicationEventPublisher publisher;
    private final LogAuditoriaRepository repository;

    public AuditoriaService(ApplicationEventPublisher publisher, LogAuditoriaRepository repository) {
        this.publisher = publisher;
        this.repository = repository;
    }

    /**
     * Registra um evento. Nunca lança exceção: se algo falhar, só vai para o
     * log da aplicação, para a auditoria não derrubar a operação principal.
     * O log só é gravado depois que a operação original for confirmada.
     */
    public void registrar(TipoEventoAuditoria tipo, Long entidadeId, String descricao) {
        try {
            Authentication autenticacao = SecurityContextHolder.getContext().getAuthentication();

            Long autorId = null;
            String autorNome = null;
            String autorEmail = null;
            if (autenticacao != null && autenticacao.getPrincipal() instanceof UserDetailsImpl principal) {
                User autor = principal.getUser();
                autorId = autor.getId();
                autorNome = autor.getNome();
                autorEmail = autor.getEmail();
            }

            publisher.publishEvent(new EventoAuditoria(
                    tipo, entidadeId, limitar(descricao), autorId, autorNome, autorEmail, LocalDateTime.now()));
        } catch (RuntimeException ex) {
            log.warn("Não foi possível registrar o evento de auditoria {} (id={})", tipo, entidadeId, ex);
        }
    }

    /** Lista os logs, do mais recente para o mais antigo, com filtros opcionais. */
    @Transactional(readOnly = true)
    public Page<LogAuditoriaResponseDTO> listar(TipoEventoAuditoria tipo, EntidadeAuditada entidade,
                                                LocalDate inicio, LocalDate fim, String busca,
                                                int page, int size) {
        if (inicio != null && fim != null && inicio.isAfter(fim)) {
            throw new BusinessRuleException("A data inicial não pode ser posterior à data final.");
        }

        LocalDateTime de = inicio != null ? inicio.atStartOfDay() : INICIO_PADRAO;
        // Fim exclusivo no começo do dia seguinte: inclui o dia final inteiro.
        LocalDateTime ate = fim != null ? fim.plusDays(1).atStartOfDay() : FIM_PADRAO;
        String termo = (busca == null || busca.isBlank()) ? null : busca.trim();

        int tamanho = Math.min(Math.max(size, 1), TAMANHO_MAXIMO_PAGINA);
        PageRequest pageable = PageRequest.of(Math.max(page, 0), tamanho);

        return repository.pesquisar(tipo, entidade, de, ate, termo, pageable).map(this::toResponse);
    }

    private String limitar(String descricao) {
        if (descricao == null) {
            return "";
        }
        return descricao.length() <= TAMANHO_MAXIMO_DESCRICAO
                ? descricao
                : descricao.substring(0, TAMANHO_MAXIMO_DESCRICAO - 1) + "…";
    }

    private LogAuditoriaResponseDTO toResponse(LogAuditoria l) {
        return new LogAuditoriaResponseDTO(
                l.getId(), l.getDataHora(), l.getTipoEvento(), l.getEntidade(), l.getEntidadeId(),
                l.getDescricao(), l.getAutorId(), l.getAutorNome(), l.getAutorEmail());
    }
}