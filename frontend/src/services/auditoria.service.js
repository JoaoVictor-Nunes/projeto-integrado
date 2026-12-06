import api from '@/api/api';

/**
 * Lista os logs da aplicação (somente administrador), paginados.
 * Filtros vazios são omitidos da requisição.
 *
 * skipGlobalError: a página mostra o erro por conta própria e atualiza sozinha
 * a cada poucos segundos; sem isso, um backend fora do ar geraria um alerta
 * global novo a cada atualização.
 */
export async function listarLogs({ page = 0, size = 20, tipo, entidade, inicio, fim, busca } = {}) {
  const params = { page, size };
  if (tipo) params.tipo = tipo;
  if (entidade) params.entidade = entidade;
  if (inicio) params.inicio = inicio; // formato yyyy-MM-dd (o do <input type="date">)
  if (fim) params.fim = fim;
  if (busca) params.busca = busca;

  const { data } = await api.get('/auditoria', { params, skipGlobalError: true });
  return data; // { content: [...], page: { number, size, totalElements, totalPages } }
}