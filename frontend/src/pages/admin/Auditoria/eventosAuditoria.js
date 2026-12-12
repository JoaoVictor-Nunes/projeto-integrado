import { colors } from '@/theme/tokens';

// Estilos de badge (design.md, seção 4.4 e paleta semântica).
const ESTILOS = {
  criado: { backgroundColor: '#E8F5F3', color: colors.tealDeep, border: `1px solid ${colors.tealLight}` },
  alterado: { backgroundColor: '#EAF0F2', color: colors.info, border: '1px solid #C9D6DB' },
  atencao: { backgroundColor: '#FDF3EF', color: colors.ink, border: `1px solid ${colors.warning}` },
  removido: { backgroundColor: '#FDF3F1', color: colors.danger, border: '1px solid #F5C6CB' },
};

/** Rótulo e visual de cada tipo de evento. Precisa acompanhar o enum TipoEventoAuditoria. */
export const EVENTOS = {
  USUARIO_CRIADO: { rotulo: 'Usuário cadastrado', estilo: ESTILOS.criado },
  USUARIO_ATUALIZADO: { rotulo: 'Usuário atualizado', estilo: ESTILOS.alterado },
  USUARIO_DESATIVADO: { rotulo: 'Usuário desativado', estilo: ESTILOS.removido },
  PERFIL_ALTERADO: { rotulo: 'Perfil alterado', estilo: ESTILOS.atencao },
  MATERIAL_CRIADO: { rotulo: 'Material adicionado', estilo: ESTILOS.criado },
  MATERIAL_ATUALIZADO: { rotulo: 'Material alterado', estilo: ESTILOS.alterado },
  MATERIAL_EXCLUIDO: { rotulo: 'Material excluído', estilo: ESTILOS.removido },
};

export const ENTIDADES = {
  USUARIO: 'Usuário',
  MATERIAL: 'Material',
};

/** Se o backend ganhar um evento novo que o front ainda não conhece, mostra o código bruto. */
export function eventoDe(tipo) {
  return EVENTOS[tipo] ?? { rotulo: tipo, estilo: ESTILOS.alterado };
}