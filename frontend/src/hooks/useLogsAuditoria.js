import { useCallback, useEffect, useRef, useState } from 'react';
import { listarLogs } from '@/services/auditoria.service';

/**
 * Carrega a página de logs e, se "autoRefresh" estiver ligado, atualiza em
 * segundo plano a cada "intervaloMs" (pausando quando a aba está escondida).
 *
 * A atualização automática é silenciosa: não pisca a tela de carregamento e,
 * se falhar, mantém os dados que já estão na tela.
 */
export function useLogsAuditoria({ filtros, page, size, autoRefresh = true, intervaloMs = 20000 }) {
  const { busca, tipo, entidade, inicio, fim } = filtros;

  const [dados, setDados] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [atualizadoEm, setAtualizadoEm] = useState(null);

  // Numera as requisições para descartar respostas antigas que cheguem atrasadas
  // (ex.: o usuário trocou o filtro enquanto uma busca anterior ainda corria).
  const ultimaRequisicao = useRef(0);

  const carregar = useCallback(
    async ({ silencioso = false } = {}) => {
      const numero = ++ultimaRequisicao.current;
      if (!silencioso) {
        setLoading(true);
        setError(null);
      }

      try {
        const resposta = await listarLogs({ busca, tipo, entidade, inicio, fim, page, size });
        if (numero !== ultimaRequisicao.current) return;
        setDados(resposta);
        setAtualizadoEm(new Date());
        setError(null);
      } catch (err) {
        if (numero !== ultimaRequisicao.current) return;
        if (!silencioso) setError(err);
      } finally {
        if (numero === ultimaRequisicao.current) setLoading(false);
      }
    },
    [busca, tipo, entidade, inicio, fim, page, size]
  );

  // Carga inicial e a cada mudança de filtro ou página.
  useEffect(() => {
    carregar();
  }, [carregar]);

  // Atualização automática.
  useEffect(() => {
    if (!autoRefresh) return undefined;
    const timer = setInterval(() => {
      if (!document.hidden) carregar({ silencioso: true });
    }, intervaloMs);
    return () => clearInterval(timer);
  }, [autoRefresh, carregar, intervaloMs]);

  const recarregar = useCallback(() => carregar(), [carregar]);

  return { dados, loading, error, atualizadoEm, recarregar };
}