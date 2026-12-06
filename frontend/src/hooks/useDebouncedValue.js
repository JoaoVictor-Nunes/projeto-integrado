import { useEffect, useState } from 'react';

/**
 * Devolve o valor só depois de ele parar de mudar por "atrasoMs". Usado na
 * busca por texto: sem isso, cada letra digitada dispararia uma requisição.
 */
export function useDebouncedValue(valor, atrasoMs = 400) {
  const [debounced, setDebounced] = useState(valor);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(valor), atrasoMs);
    return () => clearTimeout(timer);
  }, [valor, atrasoMs]);

  return debounced;
}