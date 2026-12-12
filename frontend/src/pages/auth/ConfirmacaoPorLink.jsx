import { useEffect, useRef, useState } from 'react';
import { Link as RouterLink, useSearchParams } from 'react-router-dom';
import { Alert, Box, Button, CircularProgress, Typography } from '@mui/material';
import { colors, radius, shadows } from '@/theme/tokens';

/**
 * Página aberta por um link de confirmação enviado por e-mail.
 * Lê o ?token= da URL, chama `confirmar(token)` uma única vez e mostra o resultado.
 *
 * @param {string}   titulo           título da página
 * @param {Function} confirmar        (token) => Promise
 * @param {string}   mensagemSucesso  texto exibido quando dá certo
 * @param {Function} [aoConfirmar]    chamado após o sucesso (ex.: encerrar a sessão)
 */
export const ConfirmacaoPorLink = ({ titulo, confirmar, mensagemSucesso, aoConfirmar }) => {
  const [params] = useSearchParams();
  const token = params.get('token');
  const [estado, setEstado] = useState(token ? 'carregando' : 'erro');
  const [mensagem, setMensagem] = useState(token ? '' : 'Link de confirmação inválido.');
  // O token só vale uma vez: evita a 2ª chamada do StrictMode em desenvolvimento.
  const jaEnviou = useRef(false);

  useEffect(() => {
    if (!token || jaEnviou.current) return;
    jaEnviou.current = true;

    confirmar(token)
      .then(() => {
        aoConfirmar?.();
        setEstado('sucesso');
      })
      .catch((err) => {
        setEstado('erro');
        setMensagem(err?.response?.data?.detail || 'Não foi possível confirmar. Tente novamente.');
      });
  }, [token, confirmar, aoConfirmar]);

  return (
    <Box
      component="main"
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: colors.tealGhost,
        px: 2,
      }}
    >
      <Box
        sx={{
          width: '100%',
          maxWidth: 440,
          bgcolor: colors.white,
          borderRadius: radius.card,
          boxShadow: shadows.md,
          p: { xs: 3, sm: 4 },
          display: 'flex',
          flexDirection: 'column',
          gap: 2,
          textAlign: 'center',
        }}
      >
        <Typography component="h1" sx={{ fontSize: '1.4rem', fontWeight: 700, color: colors.ink }}>
          {titulo}
        </Typography>

        {estado === 'carregando' && (
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1.5, py: 2 }}>
            <CircularProgress sx={{ color: colors.tealPrimary }} />
            <Typography sx={{ color: colors.muted }}>Confirmando...</Typography>
          </Box>
        )}

        {estado === 'sucesso' && (
          <Alert severity="success" sx={{ textAlign: 'left' }}>
            {mensagemSucesso}
          </Alert>
        )}

        {estado === 'erro' && (
          <Alert severity="error" sx={{ textAlign: 'left' }}>
            {mensagem}
          </Alert>
        )}

        {estado !== 'carregando' && (
          <Button
            component={RouterLink}
            to="/login"
            variant="contained"
            disableElevation
            sx={{ bgcolor: colors.tealPrimary, '&:hover': { bgcolor: colors.tealMid }, borderRadius: radius.field }}
          >
            Ir para o login
          </Button>
        )}
      </Box>
    </Box>
  );
};

export default ConfirmacaoPorLink;
