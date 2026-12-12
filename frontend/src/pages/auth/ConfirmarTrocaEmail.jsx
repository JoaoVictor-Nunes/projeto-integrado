import { useCallback } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { confirmarTrocaEmail } from '@/services/user.service';
import { ConfirmacaoPorLink } from './ConfirmacaoPorLink';

/** Aberta pelo link enviado ao e-mail novo. Só aqui o e-mail da conta muda. */
const ConfirmarTrocaEmail = () => {
  const { logout } = useAuth();

  // O e-mail identifica o usuário na sessão: depois da troca, a sessão antiga
  // não vale mais e é preciso entrar de novo com o e-mail novo.
  const encerrarSessao = useCallback(() => {
    if (sessionStorage.getItem('token')) logout();
  }, [logout]);

  return (
    <ConfirmacaoPorLink
      titulo="Confirmar novo e-mail"
      confirmar={confirmarTrocaEmail}
      aoConfirmar={encerrarSessao}
      mensagemSucesso="E-mail alterado com sucesso. Entre novamente usando o novo e-mail."
    />
  );
};

export default ConfirmarTrocaEmail;
