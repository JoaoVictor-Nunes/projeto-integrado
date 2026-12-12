import { confirmarTrocaSenha } from '@/services/user.service';
import { ConfirmacaoPorLink } from './ConfirmacaoPorLink';

/** Aberta pelo link do e-mail ao pedir troca de senha no perfil. Só aqui a senha muda. */
const ConfirmarTrocaSenha = () => (
  <ConfirmacaoPorLink
    titulo="Confirmar troca de senha"
    confirmar={confirmarTrocaSenha}
    mensagemSucesso="Senha alterada com sucesso. Use a nova senha no próximo acesso."
  />
);

export default ConfirmarTrocaSenha;
