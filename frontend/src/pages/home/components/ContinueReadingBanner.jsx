import { Box, Button, Chip, Paper, Skeleton, Stack, Typography } from '@mui/material';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import AutoStoriesOutlinedIcon from '@mui/icons-material/AutoStoriesOutlined';
import FavoriteBorderOutlinedIcon from '@mui/icons-material/FavoriteBorderOutlined';
import LibraryBooksOutlinedIcon from '@mui/icons-material/LibraryBooksOutlined';
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import { useNavigate } from 'react-router-dom';
import { colors, radius, shadows } from '@/theme/tokens';
import { formatarDataSessao } from '../utils/homeHelpers';

function MiniStat({ icon, valor, rotulo, onClick }) {
  return (
    <Box
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={(e) => onClick && e.key === 'Enter' && onClick()}
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1.25,
        px: 1.75,
        py: 1.25,
        borderRadius: radius.md,
        bgcolor: 'rgba(255, 255, 255, 0.12)',
        border: '1px solid rgba(255, 255, 255, 0.18)',
        cursor: onClick ? 'pointer' : 'default',
        transition: 'background-color 0.2s ease',
        '&:hover': onClick ? { bgcolor: 'rgba(255, 255, 255, 0.2)' } : {},
      }}
    >
      <Box sx={{ color: colors.tealLight, display: 'grid', placeItems: 'center' }}>
        {icon}
      </Box>
      <Box>
        <Typography sx={{ fontSize: 18, fontWeight: 700, color: colors.white, lineHeight: 1.1 }}>
          {valor}
        </Typography>
        <Typography sx={{ fontSize: 11.5, color: 'rgba(255,255,255,0.82)' }}>
          {rotulo}
        </Typography>
      </Box>
    </Box>
  );
}

/**
 * Hero da Home: saudação + resumo rápido do leitor + destaque "O que você está vendo agora"
 * (última obra aberta para retomar em 1 clique).
 */
export default function ContinueReadingBanner({
  primeiroNome,
  logado,
  ultimoLivro,
  totalLidos,
  totalFavoritos,
  totalAcervo,
  loading,
}) {
  const navigate = useNavigate();

  return (
    <Paper
      elevation={0}
      sx={{
        p: { xs: 2.5, md: 3.5 },
        borderRadius: radius.card,
        background: `linear-gradient(135deg, ${colors.tealDeep} 0%, ${colors.tealMid} 62%, ${colors.tealPrimary} 100%)`,
        color: colors.white,
        boxShadow: shadows.lg,
        overflow: 'hidden',
      }}
    >
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', lg: '1.35fr 1fr' },
          gap: 3,
          alignItems: 'center',
        }}
      >
        {/* Lado esquerdo: boas-vindas + indicadores rápidos */}
        <Box>
          <Typography
            sx={{
              fontSize: 11.5,
              fontWeight: 700,
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              color: colors.tealLight,
              mb: 0.75,
            }}
          >
            BIBLIOTECA VIRTUAL • SIBV
          </Typography>

          <Typography
            component="h1"
            sx={{
              fontSize: { xs: '1.65rem', md: '2.15rem' },
              fontWeight: 700,
              color: colors.white,
              letterSpacing: '-0.02em',
              lineHeight: 1.2,
              m: 0,
            }}
          >
            Olá, {primeiroNome}!
          </Typography>

          <Typography
            sx={{
              mt: 1,
              color: 'rgba(255,255,255,0.88)',
              fontSize: 14.5,
              maxWidth: 520,
              lineHeight: 1.55,
            }}
          >
            {ultimoLivro
              ? 'Retome sua última leitura exatamente de onde parou ou descubra novas recomendações do acervo.'
              : 'Explore o catálogo digital, salve seus livros favoritos e acompanhe seu histórico de leituras em um só lugar.'}
          </Typography>

          <Box
            sx={{
              mt: 2.5,
              display: 'grid',
              gridTemplateColumns: { xs: 'repeat(3, minmax(0, 1fr))' },
              gap: 1.25,
              maxWidth: 520,
            }}
          >
            <MiniStat
              icon={<AutoStoriesOutlinedIcon fontSize="small" />}
              valor={totalLidos}
              rotulo={totalLidos === 1 ? 'Obra lida' : 'Obras lidas'}
              onClick={logado ? () => navigate('/historico') : undefined}
            />
            <MiniStat
              icon={<FavoriteBorderOutlinedIcon fontSize="small" />}
              valor={totalFavoritos}
              rotulo="Favoritos"
              onClick={logado ? () => navigate('/favoritos') : undefined}
            />
            <MiniStat
              icon={<LibraryBooksOutlinedIcon fontSize="small" />}
              valor={totalAcervo}
              rotulo="No acervo"
              onClick={() => navigate('/acervo')}
            />
          </Box>
        </Box>

        {/* Lado direito: card "O que você está vendo agora" */}
        {loading ? (
          <Skeleton
            variant="rounded"
            height={176}
            sx={{ borderRadius: '16px', bgcolor: 'rgba(255,255,255,0.16)' }}
          />
        ) : ultimoLivro ? (
          <Box
            sx={{
              p: 2.25,
              borderRadius: '16px',
              bgcolor: colors.white,
              color: colors.ink,
              boxShadow: shadows.md,
              display: 'flex',
              gap: 2,
              alignItems: 'center',
            }}
          >
            {ultimoLivro.capaUrl ? (
              <Box
                component="img"
                src={ultimoLivro.capaUrl}
                alt={`Capa de ${ultimoLivro.titulo}`}
                sx={{
                  width: 82,
                  height: 114,
                  objectFit: 'cover',
                  borderRadius: '10px',
                  border: `1px solid ${colors.restBorder}`,
                  flexShrink: 0,
                }}
              />
            ) : (
              <Box
                sx={{
                  width: 82,
                  height: 114,
                  borderRadius: '10px',
                  bgcolor: colors.tealSurface,
                  color: colors.tealDeep,
                  display: 'grid',
                  placeItems: 'center',
                  flexShrink: 0,
                }}
              >
                <MenuBookOutlinedIcon sx={{ fontSize: 34 }} />
              </Box>
            )}

            <Box sx={{ minWidth: 0, flex: 1 }}>
              <Chip
                size="small"
                label="Vendo recentemente"
                sx={{
                  height: 22,
                  fontSize: 10.5,
                  fontWeight: 700,
                  bgcolor: colors.tealSurface,
                  color: colors.tealDeep,
                  mb: 0.75,
                }}
              />

              <Typography
                sx={{
                  fontWeight: 700,
                  fontSize: 16,
                  color: colors.ink,
                  lineHeight: 1.25,
                  display: '-webkit-box',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                }}
              >
                {ultimoLivro.titulo}
              </Typography>

              <Typography noWrap sx={{ fontSize: 12.5, color: colors.muted, mt: 0.35 }}>
                {ultimoLivro.autor}
              </Typography>

              <Typography sx={{ fontSize: 11.5, color: colors.tealMid, fontWeight: 600, mt: 0.4 }}>
                {formatarDataSessao(ultimoLivro.ultimoAcesso)}
              </Typography>

              <Button
                size="small"
                variant="contained"
                startIcon={<PlayArrowRoundedIcon />}
                onClick={() => navigate(`/material/${ultimoLivro.id}`)}
                sx={{
                  mt: 1.25,
                  bgcolor: colors.tealPrimary,
                  borderRadius: radius.field,
                  px: 2,
                  fontWeight: 600,
                  '&:hover': { bgcolor: colors.tealMid },
                }}
              >
                Continuar leitura
              </Button>
            </Box>
          </Box>
        ) : (
          <Box
            sx={{
              p: 2.5,
              borderRadius: '16px',
              bgcolor: 'rgba(255,255,255,0.12)',
              border: '1px dashed rgba(255,255,255,0.35)',
              textAlign: 'left',
            }}
          >
            <Stack direction="row" spacing={1.25} alignItems="center" sx={{ mb: 1 }}>
              <MenuBookOutlinedIcon sx={{ color: colors.tealLight }} />
              <Typography sx={{ fontWeight: 700, fontSize: 16, color: colors.white }}>
                Comece sua próxima leitura
              </Typography>
            </Stack>
            <Typography sx={{ fontSize: 13.5, color: 'rgba(255,255,255,0.85)', mb: 2 }}>
              Assim que você abrir uma obra, ela aparecerá aqui para você retomar com um clique.
            </Typography>
            <Button
              variant="contained"
              endIcon={<ArrowForwardIcon />}
              onClick={() => navigate(logado ? '/acervo' : '/login')}
              sx={{
                bgcolor: colors.white,
                color: colors.tealDeep,
                borderRadius: radius.pill,
                fontWeight: 700,
                px: 2.5,
                '&:hover': { bgcolor: colors.tealGhost },
              }}
            >
              {logado ? 'Explorar acervo' : 'Entrar na conta'}
            </Button>
          </Box>
        )}
      </Box>
    </Paper>
  );
}
