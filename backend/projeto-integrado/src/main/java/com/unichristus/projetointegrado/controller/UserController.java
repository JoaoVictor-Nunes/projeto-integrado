package com.unichristus.projetointegrado.controller;

import java.net.URI;

import com.unichristus.projetointegrado.domain.dto.user.*;
import com.unichristus.projetointegrado.domain.model.TipoPerfil;
import com.unichristus.projetointegrado.security.UserDetailsImpl;
import com.unichristus.projetointegrado.service.UserService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PagedModel;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.web.bind.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

@RestController
@RequestMapping("/api/users")
public class UserController {
    private final UserService service;

    public UserController(UserService service) {
        this.service = service;
    }

    @PostMapping
    public ResponseEntity<UserResponseDTO> cadastrar(@Valid @RequestBody UserCreateDTO dto) {
        UserResponseDTO criado = service.cadastrarUsuario(dto);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/id")
                .buildAndExpand(criado.getId())
                .toUri();
        return ResponseEntity.created(location).body(criado);
    }

    @GetMapping
    public ResponseEntity<PagedModel<UserResponseDTO>> listar(
            @RequestParam(required = false) String busca,
            @RequestParam(required = false)TipoPerfil perfil,
            @PageableDefault(size = 20, sort = "nome", direction = Sort.Direction.ASC) Pageable pageable) {
        Page<UserResponseDTO> pagina = service.listarUsuariosPaginado(busca,perfil, pageable);
        return ResponseEntity.ok(new PagedModel<>(pagina));
    }

    @GetMapping("/{id}")
    public ResponseEntity<UserResponseDTO> buscarPorId(@PathVariable Long id,
                                                       @AuthenticationPrincipal UserDetailsImpl principal) {
        exigirProprioUsuarioOuAdmin(id, principal);
        return ResponseEntity.ok(service.buscarPorId(id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<UserResponseDTO> atualizar(@PathVariable Long id,
                                                     @Valid @RequestBody UserUpdateDTO dto,
                                                     @AuthenticationPrincipal UserDetailsImpl principal) {
        exigirProprioUsuarioOuAdmin(id, principal);
        return ResponseEntity.ok(service.atualizarUsuario(id, dto, principal.getUser().getId()));
    }

    /** Só o dono da conta ou um administrador pode ver/editar um usuário pelo id. */
    private void exigirProprioUsuarioOuAdmin(Long id, UserDetailsImpl principal) {
        var logado = principal.getUser();
        if (!logado.getId().equals(id) && logado.getPerfil() != TipoPerfil.ADMIN) {
            throw new AccessDeniedException("Você não tem permissão para acessar este usuário.");
        }
    }

    /**
     * DELETE /api/users/logout
     * Encerra a sessão do usuário autenticado removendo o refresh token guardado.
     * O usuário vem do token (Authorization), nunca do corpo da requisição.
     */
    @DeleteMapping("/logout")
    public ResponseEntity<Void> logout(Authentication authentication) {
        service.logout(authentication.getName());
        return ResponseEntity.noContent().build();
    }

    /**
     * PUT /api/users/senha
     * Pede a troca de senha do usuário autenticado. A senha NÃO muda na hora:
     * responde 202 e envia um link de confirmação para o e-mail da conta.
     * Senha atual incorreta responde 422 (e não 401) para o front não
     * confundir com sessão expirada.
     */
    @PutMapping("/senha")
    public ResponseEntity<Void> alterarSenha(Authentication authentication,
                                             @Valid @RequestBody UserChangePasswordDTO dto) {
        service.solicitarTrocaSenha(authentication.getName(), dto.senhaAtual(), dto.novaSenha());
        return ResponseEntity.accepted().build();
    }

    /** PUT /api/users/foto (multipart, parte "foto") — troca a foto do usuário autenticado. */
    @PutMapping(value = "/foto", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<UserResponseDTO> atualizarFoto(Authentication authentication,
                                                         @RequestPart("foto") MultipartFile foto) {
        return ResponseEntity.ok(service.atualizarFoto(authentication.getName(), foto));
    }

    /** DELETE /api/users/foto — remove a foto do usuário autenticado. */
    @DeleteMapping("/foto")
    public ResponseEntity<UserResponseDTO> removerFoto(Authentication authentication) {
        return ResponseEntity.ok(service.removerFoto(authentication.getName()));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> desativar(@PathVariable Long id) {
        service.desativarUsuario(id);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/{id}/perfil")
    public ResponseEntity<UserResponseDTO> alterarPerfil(
            @PathVariable Long id,
            @Valid @RequestBody AlterarPerfilRequestDTO dto,
            @AuthenticationPrincipal UserDetailsImpl principal) {
        return ResponseEntity.ok(service.alterarPerfil(id, dto.perfil(), principal.getUser().getId()));
    }

}
