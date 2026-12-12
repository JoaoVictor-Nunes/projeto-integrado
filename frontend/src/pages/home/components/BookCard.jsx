import { Box, Card, CardActionArea, CardContent, Chip, Stack, Typography } from '@mui/material';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import FavoriteIcon from '@mui/icons-material/Favorite';
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';
import { Link as RouterLink } from 'react-router-dom';
import { colors, radius, shadows } from '@/theme/tokens';

/**
 * Card compacto de obra utilizado nas prateleiras da Home
 * (Livros lidos, Recomendados e vitrine do Acervo).
 */
export default function BookCard({
  material,
  badge,
  subtituloExtra,
  ctaLabel = 'Ler agora',
  favorito = false,
}) {
  const disciplinas = material.disciplinas ?? [];

  return (
    <Card
      elevation={0}
      sx={{
        borderRadius: '16px',
        border: `1px solid ${colors.restBorder}`,
        bgcolor: colors.white,
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        overflow: 'hidden',
        transition: 'transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease',
        '&:hover': {
          transform: 'translateY(-4px)',
          boxShadow: shadows.md,
          borderColor: colors.tealLight,
        },
      }}
    >
      <CardActionArea
        component={RouterLink}
        to={`/material/${material.id}`}
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'stretch',
          justifyContent: 'flex-start',
          flexGrow: 1,
        }}
      >
        {/* Capa ou placeholder institucional */}
        <Box sx={{ position: 'relative', height: 152, bgcolor: colors.tealGhost, overflow: 'hidden' }}>
          {material.capaUrl ? (
            <Box
              component="img"
              src={material.capaUrl}
              alt={`Capa de ${material.titulo}`}
              sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
            />
          ) : (
            <Box
              sx={{
                width: '100%',
                height: '100%',
                background: `linear-gradient(135deg, ${colors.tealSurface} 0%, ${colors.tealGhost} 100%)`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <MenuBookOutlinedIcon sx={{ fontSize: 48, color: colors.tealSoft, opacity: 0.85 }} />
            </Box>
          )}

          {/* Badges sobre a capa */}
          {badge && (
            <Chip
              size="small"
              label={badge}
              sx={{
                position: 'absolute',
                top: 10,
                left: 10,
                height: 24,
                fontSize: 11,
                fontWeight: 700,
                bgcolor: 'rgba(15, 95, 89, 0.9)',
                color: colors.white,
                backdropFilter: 'blur(4px)',
              }}
            />
          )}

          <Stack
            direction="row"
            spacing={0.5}
            alignItems="center"
            sx={{ position: 'absolute', top: 10, right: 10 }}
          >
            {material.formatoArquivo && (
              <Chip
                size="small"
                label={material.formatoArquivo}
                sx={{
                  height: 22,
                  fontSize: 10.5,
                  fontWeight: 700,
                  bgcolor: 'rgba(255,255,255,0.92)',
                  color: colors.tealDeep,
                }}
              />
            )}
            {favorito && (
              <Box
                sx={{
                  width: 24,
                  height: 24,
                  borderRadius: '50%',
                  bgcolor: 'rgba(255,255,255,0.92)',
                  color: colors.tealPrimary,
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                <FavoriteIcon sx={{ fontSize: 14 }} />
              </Box>
            )}
          </Stack>
        </Box>

        <CardContent sx={{ p: 2, display: 'flex', flexDirection: 'column', flexGrow: 1 }}>
          <Typography
            sx={{
              fontWeight: 700,
              fontSize: 15,
              color: colors.ink,
              lineHeight: 1.3,
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {material.titulo}
          </Typography>

          <Typography
            noWrap
            sx={{ fontSize: 12.5, color: colors.muted, mt: 0.4 }}
          >
            {material.autor || 'Autor não informado'}
          </Typography>

          {subtituloExtra && (
            <Typography sx={{ fontSize: 11.5, color: colors.tealDeep, fontWeight: 600, mt: 0.6 }}>
              {subtituloExtra}
            </Typography>
          )}

          <Stack
            direction="row"
            flexWrap="wrap"
            gap={0.5}
            sx={{ mt: 1.25, mb: 1.5 }}
          >
            {material.generoLiterario && (
              <Chip
                size="small"
                label={material.generoLiterario}
                sx={{
                  height: 22,
                  fontSize: 11,
                  fontWeight: 600,
                  bgcolor: colors.tealGhost,
                  color: colors.tealDeep,
                  border: `1px solid ${colors.tealLight}`,
                }}
              />
            )}
            {disciplinas.slice(0, 2).map((d) => (
              <Chip
                key={d.id ?? d.nome}
                size="small"
                label={d.nome}
                sx={{
                  height: 22,
                  fontSize: 11,
                  bgcolor: colors.rest,
                  color: colors.muted,
                  fontWeight: 500,
                }}
              />
            ))}
          </Stack>

          <Typography
            sx={{
              mt: 'auto',
              fontSize: 13,
              fontWeight: 700,
              color: colors.tealPrimary,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 0.5,
              borderRadius: radius.sm,
            }}
          >
            {ctaLabel} <ArrowForwardIcon sx={{ fontSize: 16 }} />
          </Typography>
        </CardContent>
      </CardActionArea>
    </Card>
  );
}
