package com.unichristus.projetointegrado.domain.dto.auth;

import jakarta.validation.constraints.NotBlank;

public record ConfirmarTrocaEmailRequestDTO(
        @NotBlank(message = "Token de confirmação ausente.") String token) {
}
