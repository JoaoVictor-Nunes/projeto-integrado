import api from "../api/api";

/** Cadastra um novo usuário. Lança erro em caso de 409/422/400. */
export async function cadastrarUsuario({ nome, email, matricula, senha, perfil }) {
  const response = await api.post("/users", { nome, email, matricula, senha, perfil });
  return response.data; // UserResponseDTO
}

/** Lista usuários paginados, com busca textual e filtro de perfil opcionais. */
export async function listarUsuarios({ busca = "", perfil = null, page = 0, size = 20 } = {}) {
  const response = await api.get("/users", {
    params: { busca, perfil, page, size, sort: "nome,asc" },
  });
  return response.data; // PagedModel<UserResponseDTO>
}

/** Busca um usuário por ID. Lança erro 404 se não existir. */
export async function buscarUsuarioPorId(id) {
  const response = await api.get(`/users/${id}`);
  return response.data;
}

/** Atualiza nome e e-mail de um usuário existente. */
export async function atualizarUsuario(id, { nome, email }) {
  const response = await api.put(`/users/${id}`, { nome, email });
  return response.data;
}

/** Desativa (exclusão lógica) um usuário. Não retorna corpo (204). */
export async function desativarUsuario(id) {
  await api.delete(`/users/${id}`);
}

/**
 * Pede a troca de senha do usuário autenticado (PUT /users/senha → 202).
 * A senha NÃO muda na hora: o backend envia um link de confirmação para o
 * e-mail da conta, e só ao abrir o link a senha é trocada.
 * Responde 422 se a senha atual estiver errada ou a nova não atender às regras.
 */
export async function alterarSenha({ senhaAtual, novaSenha }) {
  await api.put("/users/senha", { senhaAtual, novaSenha });
}

/** Confirma a troca de senha com o token do link enviado por e-mail (rota pública). */
export async function confirmarTrocaSenha(token) {
  await api.post("/auth/confirmar-troca-senha", { token }, { skipGlobalError: true });
}

/** Confirma a troca de e-mail com o token do link enviado ao e-mail novo (rota pública). */
export async function confirmarTrocaEmail(token) {
  await api.post("/auth/confirmar-troca-email", { token }, { skipGlobalError: true });
}

/** Envia uma nova foto de perfil (PUT /users/foto, multipart). Retorna o usuário atualizado. */
export async function enviarFotoPerfil(arquivo) {
  const form = new FormData();
  form.append("foto", arquivo);
  const response = await api.put("/users/foto", form, {
    headers: { "Content-Type": "multipart/form-data" },
    skipGlobalError: true,
  });
  return response.data;
}

/** Remove a foto de perfil do usuário autenticado. */
export async function removerFotoPerfil() {
  const response = await api.delete("/users/foto", { skipGlobalError: true });
  return response.data;
}

/**
 * Encerra a sessão no servidor (DELETE /users/logout), que descarta o refresh token.
 * Precisa do token ainda salvo: chame ANTES de limpar o sessionStorage.
 */
export async function logoutUsuario() {
  await api.delete("/users/logout");
}
