package com.unichristus.projetointegrado.service;

import com.unichristus.projetointegrado.domain.dto.user.UserCreateDTO;
import com.unichristus.projetointegrado.domain.dto.user.UserResponseDTO;
import com.unichristus.projetointegrado.domain.dto.user.UserUpdateDTO;
import com.unichristus.projetointegrado.domain.model.TipoEventoAuditoria;
import com.unichristus.projetointegrado.domain.model.TipoPerfil;
import com.unichristus.projetointegrado.domain.model.User;
import com.unichristus.projetointegrado.exception.BusinessRuleException;
import com.unichristus.projetointegrado.exception.DuplicateResourceException;
import com.unichristus.projetointegrado.exception.InvalidPasswordException;
import com.unichristus.projetointegrado.exception.ResourceNotFoundException;
import com.unichristus.projetointegrado.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.unichristus.projetointegrado.exception.ArmazenamentoException;
import com.unichristus.projetointegrado.service.ArquivoValidator.TipoImagem;
import org.springframework.web.multipart.MultipartFile;


import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.UUID;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

@Service
@Transactional(readOnly = true)
public class UserService {
    private final AuditoriaService auditoriaService;
    private static final Logger log = LoggerFactory.getLogger(UserService.class);
    private static final java.security.SecureRandom RANDOM = new java.security.SecureRandom();

    private String gerarMatriculaUnica(TipoPerfil perfil) {
        String prefixo = switch (perfil) {
            case ALUNO -> "ALU";
            case PROFESSOR -> "PRO";
            case ADMIN -> "ADM";
        };
        String ano = String.valueOf(java.time.LocalDate.now().getYear());

        String candidata;
        int tentativas = 0;
        do {
            if (++tentativas > 10) {
                // Praticamente impossível com 1 milhão de combinações por ano,
                // mas evita loop infinito em caso de bug ou volume anômalo.
                throw new IllegalStateException("Não foi possível gerar uma matrícula única.");
            }
            String sufixo = String.format("%06d", RANDOM.nextInt(1_000_000));
            candidata = prefixo + ano + sufixo;
        } while (repository.existsByMatricula(candidata));

        return candidata;
    }


    private static final int TAMANHO_MINIMO_SENHA = 8;
    private static final Pattern MAIUSCULA = Pattern.compile("\\p{Lu}");
    private static final Pattern MINUSCULA = Pattern.compile("\\p{Ll}");
    private static final Pattern ESPECIAL = Pattern.compile("[^\\p{L}\\p{N}\\s]");

    private static final Duration VALIDADE_FOTO = Duration.ofHours(1);

    private final UserRepository repository;
    private final PasswordEncoder passwordEncoder;
    private final ArmazenamentoArquivoService armazenamento;
    private final ArquivoValidator validator;
    private final PasswordChangeService passwordChangeService;
    private final EmailChangeService emailChangeService;

    public UserService(UserRepository repository, PasswordEncoder passwordEncoder,
                       AuditoriaService auditoriaService, ArmazenamentoArquivoService armazenamento,
                       ArquivoValidator validator, PasswordChangeService passwordChangeService,
                       EmailChangeService emailChangeService) {
        this.repository = repository;
        this.passwordEncoder = passwordEncoder;
        this.auditoriaService = auditoriaService;
        this.armazenamento = armazenamento;
        this.validator = validator;
        this.passwordChangeService = passwordChangeService;
        this.emailChangeService = emailChangeService;
    }

    @Transactional
    public UserResponseDTO cadastrarUsuario(UserCreateDTO dto) {
        String email = normalizarEmail(dto.getEmail());
        String matricula = gerarMatriculaUnica(dto.getPerfil());

        validarSenha(dto.getSenha());
        validarUnicidade(email, matricula);

        User user = new User();
        user.setNome(dto.getNome().trim());
        user.setEmail(email);
         user.setMatricula(matricula);
        user.setSenhaHash(passwordEncoder.encode(dto.getSenha()));
        user.setPerfil(dto.getPerfil());
        user.setStatusAtivo(Boolean.TRUE);
        user.setDataCriacao(LocalDateTime.now());

        try {
            User salvo = repository.saveAndFlush(user);
            auditoriaService.registrar(TipoEventoAuditoria.USUARIO_CRIADO, salvo.getId(),
                    "Usuário cadastrado: %s (%s), perfil %s"
                            .formatted(salvo.getNome(), salvo.getEmail(), salvo.getPerfil()));
            log.info("Usuario {} cadastrado com perfil {}", salvo.getId(), salvo.getPerfil());
            return toResponse(salvo);
        } catch (DataIntegrityViolationException ex) {
           throw new DuplicateResourceException("Email ou matricula ja cadastrado.");
        }
    }

    @Transactional
    public UserResponseDTO cadastrarUsuarioVerificado(String nome, String email, TipoPerfil perfil, String senhaHash) {
        String normalizedEmail = normalizarEmail(email);
        String matricula = gerarMatriculaUnica(perfil);
        validarUnicidade(normalizedEmail, matricula);

        User user = new User();
        user.setNome(nome.trim());
        user.setEmail(normalizedEmail);
        user.setMatricula(matricula);
        user.setSenhaHash(senhaHash);
        user.setPerfil(perfil);
        user.setStatusAtivo(Boolean.TRUE);
        user.setDataCriacao(LocalDateTime.now());

        try {
            User salvo = repository.saveAndFlush(user);
            log.info("Usuario {} cadastrado apos confirmacao de e-mail", salvo.getId());
            return toResponse(salvo);
        } catch (DataIntegrityViolationException ex) {
            throw new DuplicateResourceException("Email ou matricula ja cadastrado.");
        }
    }

    /**
     * Atualiza nome e e-mail.
     * Quando o próprio usuário troca o e-mail, a troca NÃO é feita na hora: um
     * link de confirmação vai para o e-mail novo (EmailChangeService) e a
     * resposta volta com o e-mail antigo. Um administrador editando outra
     * pessoa troca o e-mail direto.
     */
    @Transactional
    public UserResponseDTO atualizarUsuario(Long id, UserUpdateDTO dto, Long solicitanteId) {
        User user = buscarEntidade(id);
        String novoEmail = normalizarEmail(dto.getEmail());
        String nomeAntes = user.getNome();
        String emailAntes = user.getEmail();

        if (repository.existsByEmailAndIdNot(novoEmail, id)) {
            throw new DuplicateResourceException("Email ja cadastrado: " + novoEmail);
        }

        boolean trocaEmail = !novoEmail.equals(emailAntes);
        boolean exigeConfirmacao = trocaEmail && id.equals(solicitanteId);

        user.setNome(dto.getNome().trim());
        if (!exigeConfirmacao) {
            user.setEmail(novoEmail);
        }

        try {
            User salvo = repository.saveAndFlush(user);
            MudancasAuditoria mudancas = new MudancasAuditoria()
                    .campo("nome", nomeAntes, salvo.getNome())
                    .campo("e-mail", emailAntes, salvo.getEmail());
            if (mudancas.houve()) {
                auditoriaService.registrar(TipoEventoAuditoria.USUARIO_ATUALIZADO, id,
                        "Dados do usuário %s atualizados — %s".formatted(salvo.getNome(), mudancas.texto()));
            }
            if (exigeConfirmacao) {
                emailChangeService.solicitar(salvo, novoEmail);
            }
            return toResponse(salvo);
        } catch (DataIntegrityViolationException ex) {
            throw new DuplicateResourceException("Email ja cadastrado: " + novoEmail);
        }
    }

    public UserResponseDTO buscarPorId(Long id) {
        return toResponse(buscarEntidade(id));
    }

    public Page<UserResponseDTO> listarUsuariosPaginado(String busca, TipoPerfil perfil, Pageable pageable) {
        String termo = (busca == null) ? "" : busca.trim();
        return repository.buscarPorTermoEPerfil(termo, perfil, pageable)
                .map(this::toResponse);
    }


    @Transactional
    public void desativarUsuario(Long id) {
        User user = buscarEntidade(id);
        if (Boolean.TRUE.equals(user.getStatusAtivo())) {
            user.setStatusAtivo(Boolean.FALSE);
            repository.save(user);
            auditoriaService.registrar(TipoEventoAuditoria.USUARIO_DESATIVADO, id,
                    "Usuário desativado: %s".formatted(user.getNome()));
            log.info("Usuario desativado");
        }
    }

    /**
     * Guarda o hash do refresh token emitido (no login e a cada renovação).
     * Só existe um refresh token válido por usuário: um novo substitui o anterior.
     */
    @Transactional
    public void registrarRefreshToken(String email, String refreshToken) {
        User user = buscarPorEmail(email);
        user.setRefreshTokenHash(hashToken(refreshToken));
        repository.save(user);
    }

    /** O refresh token recebido é exatamente o último emitido para este usuário? */
    public boolean refreshTokenValido(String email, String refreshToken) {
        return repository.findByEmailIgnoreCase(email)
                .map(User::getRefreshTokenHash)
                .map(salvo -> MessageDigest.isEqual(
                        salvo.getBytes(StandardCharsets.UTF_8),
                        hashToken(refreshToken).getBytes(StandardCharsets.UTF_8)))
                .orElse(false);
    }

    /**
     * Logout: remove o refresh token guardado. Depois disso o usuário não
     * consegue mais renovar o access token (o atual vale até expirar).
     */
    @Transactional
    public void logout(String email) {
        User user = buscarPorEmail(email);
        if (user.getRefreshTokenHash() != null) {
            user.setRefreshTokenHash(null);
            repository.save(user);
        }
        log.info("Logout do usuario {}", user.getId());
    }

    /**
     * Pede a troca de senha do usuário autenticado, exigindo a senha atual.
     * A senha NÃO é trocada aqui: um link de confirmação é enviado ao e-mail
     * da conta e a troca só acontece quando ele é aberto (PasswordChangeService).
     */
    public void solicitarTrocaSenha(String email, String senhaAtual, String novaSenha) {
        User user = buscarPorEmail(email);

        if (!passwordEncoder.matches(senhaAtual, user.getSenhaHash())) {
            throw new InvalidPasswordException("Senha atual incorreta.");
        }
        if (passwordEncoder.matches(novaSenha, user.getSenhaHash())) {
            throw new InvalidPasswordException("A nova senha deve ser diferente da atual.");
        }
        validarSenha(novaSenha);

        passwordChangeService.solicitar(user, passwordEncoder.encode(novaSenha));
    }

    /** Troca a foto de perfil do usuário autenticado. */
    @Transactional
    public UserResponseDTO atualizarFoto(String email, MultipartFile foto) {
        User user = buscarPorEmail(email);
        TipoImagem tipo = validator.validarFotoPerfil(foto);

        String chave = "fotos-perfil/%s.%s".formatted(UUID.randomUUID(), tipo.extensao());
        armazenamento.enviar(chave, foto, tipo.contentType());

        String fotoAntiga = user.getFotoChave();
        user.setFotoChave(chave);
        try {
            repository.saveAndFlush(user);
        } catch (RuntimeException ex) {
            armazenamento.remover(chave);
            throw ex;
        }
        armazenamento.remover(fotoAntiga);
        log.info("Foto de perfil atualizada pelo usuario {}", user.getId());
        return toResponse(user);
    }

    /** Remove a foto de perfil do usuário autenticado. */
    @Transactional
    public UserResponseDTO removerFoto(String email) {
        User user = buscarPorEmail(email);
        String fotoAntiga = user.getFotoChave();
        if (fotoAntiga != null) {
            user.setFotoChave(null);
            repository.save(user);
            armazenamento.remover(fotoAntiga);
        }
        return toResponse(user);
    }

    private User buscarPorEmail(String email) {
        return repository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResourceNotFoundException("Usuário não encontrado."));
    }

    private static String hashToken(String token) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                    .digest(token.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 indisponível", ex);
        }
    }

    private User buscarEntidade(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Usuário não encontrado: id= " + id));
    }

    private void validarUnicidade(String email, String matricula) {
        if(repository.existsByEmail(email)) {
            throw new DuplicateResourceException("Email ja cadastrado: " + email);
        }
    }
    private void validarSenha(String senha) {
        List<String> falhas = new ArrayList<>();

        if (senha == null || senha.length() < TAMANHO_MINIMO_SENHA) {
            falhas.add("ter no mínimo " + TAMANHO_MINIMO_SENHA + " caracteres");
        }
        if (senha == null || !MAIUSCULA.matcher(senha).find()) {
            falhas.add("conter ao menos uma letra maiúscula");
        }
        if (senha == null || !MINUSCULA.matcher(senha).find()) {
            falhas.add("conter ao menos uma letra minúscula");
        }
        if (senha == null || !ESPECIAL.matcher(senha).find()) {
            falhas.add("conter ao menos um caractere especial");
        }

        if (!falhas.isEmpty()) {
            throw new InvalidPasswordException("A senha deve " + String.join("; ", falhas) + ".");
        }
    }

    private String normalizarEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    public UserResponseDTO toResponse(User user) {
        return new UserResponseDTO(
        user.getId(),
        user.getNome(),
        user.getEmail(),
        user.getMatricula(),
        user.getPerfil(),
        user.getStatusAtivo(),
        gerarUrlFoto(user));
    }

    /** Link temporário da foto. Se o MinIO falhar, segue sem foto em vez de quebrar login/perfil. */
    private String gerarUrlFoto(User user) {
        if (user.getFotoChave() == null || user.getFotoChave().isBlank()) {
            return null;
        }
        try {
            return armazenamento.gerarUrlLeitura(user.getFotoChave(), VALIDADE_FOTO, false, null);
        } catch (ArmazenamentoException ex) {
            log.warn("Nao foi possivel gerar o link da foto do usuario {}", user.getId(), ex);
            return null;
        }
    }

    @Transactional
    public UserResponseDTO alterarPerfil(Long id, TipoPerfil novoPerfil, Long solicitanteId) {
        User user = buscarEntidade(id);

        // Evita o administrador se rebaixar sem querer e ficar sem acesso.
        if (user.getId().equals(solicitanteId)) {
            throw new BusinessRuleException("Você não pode alterar o seu próprio perfil.");
        }

        TipoPerfil anterior = user.getPerfil();
        if (anterior == novoPerfil) {
            return toResponse(user); // nada mudou: não grava log
        }

        user.setPerfil(novoPerfil);
        User salvo = repository.save(user);

        auditoriaService.registrar(TipoEventoAuditoria.PERFIL_ALTERADO, id,
                "Perfil de %s alterado: %s → %s".formatted(salvo.getNome(), anterior, novoPerfil));
        return toResponse(salvo);
    }

}
