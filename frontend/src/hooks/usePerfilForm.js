import { useState } from 'react';
import { atualizarUsuario, alterarSenha } from '@/services/user.service';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SENHA_MIN = 8; // mesmo mínimo da redefinição de senha
const SENHAS_VAZIAS = { atual: '', nova: '', confirmar: '' };

const extrairMensagem = (err, padrao) => {
  const data = err?.response?.data;
  if (data?.erros) return Object.values(data.erros).join(' | ');
  return data?.detail || padrao;
};

/**
 * Controla o formulário de perfil: dados pessoais + troca de senha opcional.
 *
 * @param {object} user         usuário logado (vem do useAuth)
 * @param {Function} refreshUser recarrega o usuário no contexto após salvar
 */
export const usePerfilForm = (user, refreshUser) => {
  // Valores "salvos": voltam a ser recalculados quando o refreshUser atualiza o user.
  const original = { nome: user?.nome ?? '', email: user?.email ?? '' };

  const [dados, setDados] = useState(original);
  const [senhas, setSenhas] = useState(SENHAS_VAZIAS);
  const [erros, setErros] = useState({});
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState(null); // { tipo: 'success' | 'error' | 'info', mensagem }

  const dadosAlterados =
    dados.nome.trim() !== original.nome || dados.email.trim() !== original.email;
  // A troca de senha só é considerada quando "nova" ou "confirmar" são preenchidas.
  // Ignorar "atual" sozinha evita que o preenchimento automático do navegador
  // (que costuma preencher a senha salva do login) force a troca de senha.
  const senhaPreenchida = Boolean(senhas.nova || senhas.confirmar);
  const isDirty = dadosAlterados || senhaPreenchida;

  const limparErro = (campo) =>
    setErros((prev) => (prev[campo] ? { ...prev, [campo]: undefined } : prev));

  const updateDado = (campo, valor) => {
    setDados((prev) => ({ ...prev, [campo]: valor }));
    limparErro(campo);
  };

  const updateSenha = (campo, valor) => {
    setSenhas((prev) => ({ ...prev, [campo]: valor }));
    limparErro(campo);
  };

  const validar = () => {
    const novos = {};

    if (dados.nome.trim().length < 3) novos.nome = 'Informe seu nome completo.';
    if (!EMAIL_REGEX.test(dados.email.trim())) novos.email = 'Informe um e-mail válido.';

    if (senhaPreenchida) {
      if (!senhas.atual) novos.atual = 'Informe a senha atual.';
      if (senhas.nova.length < SENHA_MIN) {
        novos.nova = `A nova senha precisa ter ao menos ${SENHA_MIN} caracteres.`;
      } else if (senhas.nova === senhas.atual) {
        novos.nova = 'A nova senha deve ser diferente da atual.';
      }
      if (senhas.confirmar !== senhas.nova) novos.confirmar = 'As senhas não coincidem.';
    }

    setErros(novos);
    return Object.keys(novos).length === 0;
  };

  const salvar = async (e) => {
    e?.preventDefault();
    if (loading || !isDirty) return;
    if (!validar()) return;

    setLoading(true);
    setFeedback(null);
    let dadosSalvos = false;
    let emailPendente = null;

    try {
      if (dadosAlterados) {
        const emailPedido = dados.email.trim();
        const salvo = await atualizarUsuario(user.id, {
          nome: dados.nome.trim(),
          email: emailPedido,
        });
        dadosSalvos = true;

        // O backend só troca o e-mail depois da confirmação pelo link enviado
        // ao e-mail novo: até lá, a conta continua com o e-mail antigo.
        if (salvo.email.toLowerCase() !== emailPedido.toLowerCase()) {
          emailPendente = emailPedido;
          setDados({ nome: salvo.nome, email: salvo.email });
        }
      }

      if (senhaPreenchida) {
        // A senha só muda depois que o usuário clicar no link enviado por e-mail.
        await alterarSenha({ senhaAtual: senhas.atual, novaSenha: senhas.nova });
        setSenhas(SENHAS_VAZIAS);
      }

      await refreshUser();

      const avisos = [];
      if (emailPendente) {
        avisos.push(
          `Enviamos um link de confirmação para ${emailPendente}. O e-mail da conta só será trocado depois que você clicar nele.`,
        );
      }
      if (senhaPreenchida) {
        avisos.push(
          `Enviamos um link de confirmação para ${user.email}. Sua senha só será alterada depois que você clicar nele.`,
        );
      }
      setFeedback(
        avisos.length
          ? { tipo: 'info', mensagem: avisos.join(' ') }
          : { tipo: 'success', mensagem: 'Alterações salvas com sucesso.' },
      );
    } catch (err) {
      // Se os dados já foram gravados e só a senha falhou, mantém o contexto em dia.
      if (dadosSalvos) await refreshUser().catch(() => {});
      setFeedback({
        tipo: 'error',
        mensagem: extrairMensagem(err, 'Não foi possível salvar as alterações. Tente novamente.'),
      });
    } finally {
      setLoading(false);
    }
  };

  const cancelar = () => {
    setDados(original);
    setSenhas(SENHAS_VAZIAS);
    setErros({});
    setFeedback(null);
  };

  const notificar = (tipo, mensagem) => setFeedback({ tipo, mensagem });
  const fecharFeedback = () => setFeedback(null);

  return {
    dados,
    senhas,
    erros,
    loading,
    feedback,
    isDirty,
    updateDado,
    updateSenha,
    salvar,
    cancelar,
    notificar,
    fecharFeedback,
  };
};
