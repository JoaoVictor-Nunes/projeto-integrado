package com.unichristus.projetointegrado.service;

import com.unichristus.projetointegrado.domain.model.TipoEventoAuditoria;
import com.unichristus.projetointegrado.domain.model.User;
import com.unichristus.projetointegrado.exception.BusinessRuleException;
import com.unichristus.projetointegrado.exception.DuplicateResourceException;
import com.unichristus.projetointegrado.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.util.UriComponentsBuilder;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Troca do e-mail da própria conta com confirmação.
 *
 * O e-mail novo fica pendente e um link é enviado PARA O E-MAIL NOVO (prova
 * que ele pertence ao usuário); o e-mail antigo recebe um aviso. A troca só
 * acontece quando o link é aberto. Sem isso, quem pegasse a sessão aberta de
 * alguém poderia trocar o e-mail e depois usar "esqueci a senha" para tomar
 * a conta, contornando a confirmação da troca de senha.
 */
@Service
public class EmailChangeService {

    private static final Logger log = LoggerFactory.getLogger(EmailChangeService.class);
    private static final int EXPIRACAO_MINUTOS = 30;
    private static final SecureRandom RANDOM = new SecureRandom();

    private final UserRepository userRepository;
    private final EmailService emailService;
    private final AuditoriaService auditoriaService;
    private final String frontendUrl;

    /** Chave: SHA-256 do token (o token em si só existe no link do e-mail). */
    private final Map<String, TrocaPendente> pendentes = new ConcurrentHashMap<>();

    public EmailChangeService(UserRepository userRepository, EmailService emailService,
                              AuditoriaService auditoriaService,
                              @Value("${app.frontend-url:http://localhost:5173}") String frontendUrl) {
        this.userRepository = userRepository;
        this.emailService = emailService;
        this.auditoriaService = auditoriaService;
        this.frontendUrl = frontendUrl;
    }

    /**
     * Guarda o e-mail novo como pendente, envia o link ao e-mail novo e avisa o antigo.
     * Um novo pedido do mesmo usuário cancela o anterior.
     */
    public void solicitar(User user, String novoEmail) {
        removerExpirados();
        pendentes.values().removeIf(p -> p.userId().equals(user.getId()));

        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        String chave = hash(token);

        pendentes.put(chave, new TrocaPendente(user.getId(), novoEmail,
                LocalDateTime.now().plusMinutes(EXPIRACAO_MINUTOS)));

        String link = UriComponentsBuilder.fromUriString(frontendUrl)
                .path("/confirmar-troca-email")
                .queryParam("token", token)
                .toUriString();

        try {
            emailService.enviarLinkConfirmacaoTrocaEmail(novoEmail, link);
        } catch (RuntimeException ex) {
            pendentes.remove(chave);
            throw ex;
        }

        // O aviso ao e-mail antigo é melhor esforço: se falhar, o pedido continua valendo.
        try {
            emailService.enviarAvisoTrocaEmail(user.getEmail(), novoEmail);
        } catch (RuntimeException ex) {
            log.warn("Nao foi possivel avisar o e-mail antigo do usuario {}", user.getId(), ex);
        }
        log.info("Link de confirmacao de troca de e-mail enviado ao usuario {}", user.getId());
    }

    /** Aplica a troca de e-mail se o token for válido. O token só vale uma vez. */
    @Transactional
    public void confirmar(String token) {
        TrocaPendente pendente = token == null ? null : pendentes.remove(hash(token));
        if (pendente == null || pendente.expiraEm().isBefore(LocalDateTime.now())) {
            throw new BusinessRuleException("Link de confirmação inválido ou expirado. Solicite a troca de e-mail novamente.");
        }

        User user = userRepository.findById(pendente.userId())
                .orElseThrow(() -> new BusinessRuleException("Link de confirmação inválido ou expirado."));

        if (userRepository.existsByEmailAndIdNot(pendente.novoEmail(), user.getId())) {
            throw new DuplicateResourceException("Este e-mail já está em uso por outra conta.");
        }

        String emailAntigo = user.getEmail();
        user.setEmail(pendente.novoEmail());
        // O e-mail identifica o usuário nos tokens: as sessões antigas deixam de valer
        // e ele entra de novo usando o e-mail novo.
        user.setRefreshTokenHash(null);
        try {
            userRepository.saveAndFlush(user);
        } catch (DataIntegrityViolationException ex) {
            throw new DuplicateResourceException("Este e-mail já está em uso por outra conta.");
        }

        auditoriaService.registrar(TipoEventoAuditoria.USUARIO_ATUALIZADO, user.getId(),
                "E-mail do usuário %s alterado após confirmação: %s → %s"
                        .formatted(user.getNome(), emailAntigo, user.getEmail()));
        log.info("E-mail do usuario {} alterado apos confirmacao", user.getId());
    }

    private void removerExpirados() {
        LocalDateTime agora = LocalDateTime.now();
        pendentes.values().removeIf(p -> p.expiraEm().isBefore(agora));
    }

    private static String hash(String token) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 indisponível", ex);
        }
    }

    private record TrocaPendente(Long userId, String novoEmail, LocalDateTime expiraEm) {
    }
}
