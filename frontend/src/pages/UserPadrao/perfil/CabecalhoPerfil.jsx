import { useRef, useState } from 'react';
import { Avatar, Box, Button, CircularProgress, Typography } from '@mui/material';
import { colors } from '@/theme/tokens';
import { enviarFotoPerfil, removerFotoPerfil } from '@/services/user.service';
import { botaoPrimarioSx, botaoSecundarioSx } from './perfil.styles';

const TAMANHO_MAX_FOTO = 2 * 1024 * 1024; // 2 MB (mesmo limite do backend)
const TIPOS_ACEITOS = ['image/jpeg', 'image/png', 'image/webp'];

const extrairMensagem = (err, padrao) => {
  const data = err?.response?.data;
  if (data?.erros) return Object.values(data.erros).join(' | ');
  return data?.detail || padrao;
};

/**
 * Avatar + identificação do usuário + botões de foto.
 *
 * A foto é enviada ao backend (PUT /users/foto), que guarda no MinIO. Depois
 * de enviar/remover, `onFotoAlterada` recarrega o usuário no contexto, então
 * a nova foto aparece aqui e no cabeçalho do app.
 */
export const CabecalhoPerfil = ({ nome, perfilLabel, matricula, fotoUrl, onFotoAlterada, onNotificar }) => {
  const inputRef = useRef(null);
  const [enviando, setEnviando] = useState(false);

  const executar = async (acao, mensagemSucesso, mensagemErro) => {
    setEnviando(true);
    try {
      await acao();
      await onFotoAlterada?.();
      onNotificar?.('success', mensagemSucesso);
    } catch (err) {
      onNotificar?.('error', extrairMensagem(err, mensagemErro));
    } finally {
      setEnviando(false);
    }
  };

  const handleFoto = (e) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // permite escolher o mesmo arquivo de novo
    if (!file) return;

    if (!TIPOS_ACEITOS.includes(file.type)) {
      onNotificar?.('error', 'Escolha uma imagem JPG, PNG ou WEBP.');
      return;
    }
    if (file.size > TAMANHO_MAX_FOTO) {
      onNotificar?.('error', 'A foto deve ter no máximo 2 MB.');
      return;
    }

    executar(
      () => enviarFotoPerfil(file),
      'Foto de perfil atualizada.',
      'Não foi possível enviar a foto. Tente novamente.',
    );
  };

  const handleRemover = () =>
    executar(removerFotoPerfil, 'Foto de perfil removida.', 'Não foi possível remover a foto. Tente novamente.');

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '20px',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: '16px', minWidth: 0 }}>
        <Avatar
          src={fotoUrl ?? undefined}
          alt={nome ? `Foto de ${nome}` : 'Foto do perfil'}
          sx={{
            width: 76,
            height: 76,
            fontSize: '1.8rem',
            fontWeight: 600,
            bgcolor: colors.tealPrimary,
            color: colors.white,
          }}
        >
          {nome?.charAt(0)?.toUpperCase()}
        </Avatar>

        <Box sx={{ minWidth: 0 }}>
          <Typography sx={{ fontSize: '1.15rem', fontWeight: 700, color: colors.ink, overflowWrap: 'anywhere' }}>
            {nome}
          </Typography>
          <Typography sx={{ fontSize: '0.92rem', color: colors.tealMid, fontWeight: 500 }}>
            {perfilLabel}
          </Typography>
          {matricula && (
            <Typography sx={{ fontSize: '0.8rem', color: colors.muted }}>
              Matrícula {matricula}
            </Typography>
          )}
        </Box>
      </Box>

      <Box sx={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          hidden
          aria-label="Escolher foto do perfil"
          onChange={handleFoto}
        />
        <Button
          type="button"
          variant="contained"
          disableElevation
          disabled={enviando}
          startIcon={enviando ? <CircularProgress size={16} color="inherit" /> : undefined}
          onClick={() => inputRef.current?.click()}
          sx={botaoPrimarioSx}
        >
          {enviando ? 'Enviando...' : 'Enviar nova foto'}
        </Button>
        <Button
          type="button"
          variant="outlined"
          disabled={!fotoUrl || enviando}
          onClick={handleRemover}
          sx={botaoSecundarioSx}
        >
          Remover foto
        </Button>
      </Box>
    </Box>
  );
};

export default CabecalhoPerfil;
