const formatoHora = new Intl.DateTimeFormat('pt-BR', {
  hour: '2-digit',
  minute: '2-digit',
});

const formatoDiaMes = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: 'short',
});

/** Formata data/hora de uma sessão de forma amigável ("Hoje às 14:30", "Ontem às 18:10", "10 dez, 09:15"). */
export function formatarDataSessao(iso) {
  if (!iso) return '';
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) return '';

  const agora = new Date();
  const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
  const alvo = new Date(data.getFullYear(), data.getMonth(), data.getDate());
  const diffDias = Math.round((hoje - alvo) / 86400000);

  const hora = formatoHora.format(data);
  if (diffDias === 0) return `Hoje às ${hora}`;
  if (diffDias === 1) return `Ontem às ${hora}`;
  return `${formatoDiaMes.format(data)} • ${hora}`;
}

/**
 * Extrai livros únicos já acessados pelo usuário a partir do histórico (mais recente primeiro),
 * enriquecendo cada item com os metadados completos do acervo (capa, autor, gênero, disciplinas).
 */
export function extrairLivrosLidos(historico = [], mapaMateriais = new Map()) {
  const vistos = new Set();
  const lista = [];

  for (const h of historico) {
    const id = h.materialId;
    if (!id || vistos.has(id)) continue;
    vistos.add(id);

    const material = mapaMateriais.get(id);
    lista.push({
      id,
      titulo: material?.titulo || h.materialTitulo || h.titulo || 'Material sem título',
      autor: material?.autor || 'Autor não informado',
      resumo: material?.resumo || '',
      capaUrl: material?.capaUrl || null,
      generoLiterario: material?.generoLiterario || null,
      formatoArquivo: material?.formatoArquivo || null,
      etapaEnsino: material?.etapaEnsino || null,
      disciplinas: material?.disciplinas || [],
      ultimoAcesso: h.dataAcesso,
      tipoAcesso: h.tipoAcesso,
    });
  }

  return lista;
}

/**
 * Gera recomendações personalizadas cruzando disciplinas e gêneros literários
 * dos livros que o usuário leu ou favoritou com o restante do acervo.
 */
export function gerarRecomendados(materiais = [], livrosLidos = [], favoritos = [], limite = 4) {
  if (!materiais.length) return [];

  const idsLidos = new Set(livrosLidos.map((l) => l.id));
  const pesoDisciplina = new Map();
  const pesoGenero = new Map();

  const acumular = (obra, peso) => {
    (obra?.disciplinas || []).forEach((d) => {
      if (d?.nome) {
        pesoDisciplina.set(d.nome, (pesoDisciplina.get(d.nome) || 0) + peso);
      }
    });
    if (obra?.generoLiterario) {
      pesoGenero.set(
        obra.generoLiterario,
        (pesoGenero.get(obra.generoLiterario) || 0) + peso
      );
    }
  };

  livrosLidos.forEach((l) => acumular(l, 2));
  favoritos.forEach((f) => acumular(f.material, 3));

  const temPreferencias = pesoDisciplina.size > 0 || pesoGenero.size > 0;
  const naoLidos = materiais.filter((m) => !idsLidos.has(m.id));
  const candidatos = naoLidos.length > 0 ? naoLidos : materiais;

  return candidatos
    .map((m) => {
      let score = 0;
      let motivo = 'Destaque do acervo';

      if (temPreferencias) {
        let melhorDisc = null;
        let melhorPesoDisc = 0;
        (m.disciplinas || []).forEach((d) => {
          const p = pesoDisciplina.get(d.nome) || 0;
          score += p * 2;
          if (p > melhorPesoDisc) {
            melhorPesoDisc = p;
            melhorDisc = d.nome;
          }
        });

        const pGenero = m.generoLiterario ? pesoGenero.get(m.generoLiterario) || 0 : 0;
        score += pGenero * 1.5;

        if (melhorDisc) {
          motivo = `Baseado em ${melhorDisc}`;
        } else if (pGenero > 0) {
          motivo = `Gênero ${m.generoLiterario}`;
        } else {
          motivo = 'Sugestão do acervo';
        }
      }

      return { ...m, _score: score, motivoRecomendacao: motivo };
    })
    .sort((a, b) => b._score - a._score || a.titulo.localeCompare(b.titulo, 'pt-BR'))
    .slice(0, limite);
}
