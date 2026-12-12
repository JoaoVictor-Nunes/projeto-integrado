package com.unichristus.projetointegrado.service;

import com.unichristus.projetointegrado.domain.model.User;
import com.unichristus.projetointegrado.exception.BusinessRuleException;
import com.unichristus.projetointegrado.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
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
 * Troca de senha pelo perfil com confirmação por e-mail.
 *
 * O usuário informa a senha atual e a nova; a nova senha (já em hash) fica
 * pendente e um link é enviado ao e-mail da conta. A senha só é trocada
 * quando o link é aberto. Assim, quem estiver com a sessão de outra pessoa
 * aberta não consegue trocar a senha dela sem ter acesso ao e-mail.
 */
@Service
public class PasswordChangeService {

    private static final Logger log = LoggerFactory.getLogger(PasswordChangeService.class);
    private static final int EXPIRACAO_MINUTOS = 30;
    private static final SecureRandom RANDOM = new SecureRandom();

    private final UserRepository userRepository;
    private final EmailService emailService;
    private final String frontendUrl;

    /** Chave: SHA-256 do token (o token em si só existe no link do e-mail). */
    private final Map<String, TrocaPendente> pendentes = new ConcurrentHashMap<>();

    public PasswordChangeService(UserRepository userRepository, EmailService emailService,
                                 @Value("${app.frontend-url:http://localhost:5173}") String frontendUrl) {
        this.userRepository = userRepository;
        this.emailService = emailService;
        this.frontendUrl = frontendUrl;
    }

    /**
     * Guarda a nova senha (em hash) e envia o link de confirmação.
     * Um novo pedido do mesmo usuário cancela o pedido anterior.
     */
    public void solicitar(User user, String novaSenhaHash) {
        removerExpirados();
        pendentes.values().removeIf(p -> p.userId().equals(user.getId()));

        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        String chave = hash(token);

        pendentes.put(chave, new TrocaPendente(user.getId(), novaSenhaHash,
                LocalDateTime.now().plusMinutes(EXPIRACAO_MINUTOS)));

        String link = UriComponentsBuilder.fromUriString(frontendUrl)
                .path("/confirmar-troca-senha")
                .queryParam("token", token)
                .toUriString();

        try {
            emailService.enviarLinkConfirmacaoTrocaSenha(user.getEmail(), link);
        } catch (RuntimeException ex) {
            pendentes.remove(chave);
            throw ex;
        }
        log.info("Link de confirmacao de troca de senha enviado ao usuario {}", user.getId());
    }

    /** Aplica a troca de senha se o token for válido. O token só vale uma vez. */
    @Transactional
    public void confirmar(String token) {
        TrocaPendente pendente = token == null ? null : pendentes.remove(hash(token));
        if (pendente == null || pendente.expiraEm().isBefore(LocalDateTime.now())) {
            throw new BusinessRuleException("Link de confirmação inválido ou expirado. Solicite a troca de senha novamente.");
        }

        User user = userRepository.findById(pendente.userId())
                .orElseThrow(() -> new BusinessRuleException("Link de confirmação inválido ou expirado."));

        user.setSenhaHash(pendente.novaSenhaHash());
        // Encerra as outras sessões: o refresh token antigo deixa de valer.
        user.setRefreshTokenHash(null);
        userRepository.save(user);
        log.info("Senha alterada pelo usuario {} apos confirmacao por e-mail", user.getId());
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

    private record TrocaPendente(Long userId, String novaSenhaHash, LocalDateTime expiraEm) {
    }
}
