package com.unichristus.projetointegrado.Config;

import com.unichristus.projetointegrado.security.JwtAuthenticationFilter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

/**
 * Regras de acesso da API. IMPORTANTE: o Spring Security usa a PRIMEIRA regra
 * que casar com a requisição, então as mais específicas vêm antes das gerais.
 *
 * O nome do perfil em hasRole("ADMIN") tem que ser igual ao do enum TipoPerfil
 * (ALUNO, PROFESSOR, ADMIN). O Spring acrescenta o prefixo ROLE_ sozinho.
 */
@Configuration
@EnableWebSecurity
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;

    public SecurityConfig(JwtAuthenticationFilter jwtAuthenticationFilter) {
        this.jwtAuthenticationFilter = jwtAuthenticationFilter;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .cors(Customizer.withDefaults())
                .csrf(csrf -> csrf.disable())
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                // Sem login (ou com a sessão expirada) a resposta é 401, e não 403.
                // Assim o api.js consegue renovar o token; 403 fica só para quem
                // está logado mas não tem permissão.
                .exceptionHandling(ex -> ex.authenticationEntryPoint(
                        new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
                .authorizeHttpRequests(auth -> auth
                        // --- Autenticação ---
                        .requestMatchers("/api/auth/me").authenticated()
                        .requestMatchers("/api/auth/**").permitAll()
                        // --- Somente administrador ---
                        .requestMatchers("/api/auditoria", "/api/auditoria/**").hasRole("ADMIN")
                        // Alterar o perfil de alguém precisa vir ANTES do permitAll de /api/users.
                        .requestMatchers(HttpMethod.PATCH, "/api/users/*/perfil").hasRole("ADMIN")
                        // --- Acervo e disciplinas: ler = usuário logado; escrever = administrador ---
                        .requestMatchers(HttpMethod.GET,
                                "/api/materiais", "/api/materiais/**",
                                "/api/disciplinas", "/api/disciplinas/**").authenticated()
                        .requestMatchers(
                                "/api/materiais", "/api/materiais/**",
                                "/api/disciplinas", "/api/disciplinas/**").hasRole("ADMIN")

                        // --- Usuários ---
                        // Estas duas agem sobre o usuário do token: vêm antes do permitAll abaixo.
                        .requestMatchers("/api/users/logout", "/api/users/senha").authenticated()
                        // ATENÇÃO: libera TUDO em /api/users sem login (inclusive listar, editar e
                        // desativar). O cadastro público precisa ficar aberto, o resto deveria ser
                        // restrito. Ver o aviso na resposta.
                        .requestMatchers("/api/users", "/api/users/**").permitAll()

                        .anyRequest().authenticated())
                .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }
}