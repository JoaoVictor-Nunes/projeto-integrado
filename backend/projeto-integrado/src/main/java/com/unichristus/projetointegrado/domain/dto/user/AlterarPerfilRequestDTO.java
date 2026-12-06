package com.unichristus.projetointegrado.domain.dto.user;

import com.unichristus.projetointegrado.domain.model.TipoPerfil;
import jakarta.validation.constraints.NotNull;

public record AlterarPerfilRequestDTO(
        @NotNull(message = "O perfil é obrigatório.") TipoPerfil perfil) {
}