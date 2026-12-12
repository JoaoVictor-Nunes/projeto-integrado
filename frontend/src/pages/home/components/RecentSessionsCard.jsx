import { Box, Button, ButtonBase, Chip, Paper, Skeleton, Stack, Typography } from '@mui/material';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import HistoryOutlinedIcon from '@mui/icons-material/HistoryOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import { useNavigate } from 'react-router-dom';
import { colors, radius, shadows } from '@/theme/tokens';
import { formatarDataSessao } from '../utils/homeHelpers';

/**
 * Painel lateral "Últimas sessões / Histórico recente" na Home.
 */
export default function RecentSessionsCard({ sessoes = [], loading, logado }) {
  const navigate = useNavigate();

  return (
    <Paper
      elevation={0}
      sx={{
        p: 2.5,
        borderRadius: '16px',
        border: `1px solid ${colors.restBorder}`,
        bgcolor: colors.white,
        boxShadow: shadows.sm,
      }}
    >
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
        <Stack direction="row" spacing={1} alignItems="center">
          <Box
            sx={{
              width: 34,
              height: 34,
              borderRadius: '10px',
              bgcolor: colors.tealSurface,
              color: colors.tealDeep,
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <HistoryOutlinedIcon fontSize="small" />
          </Box>
          <Box>
            <Typography sx={{ fontWeight: 700, fontSize: 15.5, color: colors.ink, lineHeight: 1.2 }}>
              Últimas sessões
            </Typography>
            <Typography sx={{ fontSize: 12, color: colors.muted }}>
              Seu histórico recente de acessos
            </Typography>
          </Box>
        </Stack>

        {logado && (
          <Button
            size="small"
            endIcon={<ArrowForwardIcon sx={{ fontSize: 15 }} />}
            onClick={() => navigate('/historico')}
            sx={{ color: colors.tealDeep, fontWeight: 600, fontSize: 12.5 }}
          >
            Ver tudo
          </Button>
        )}
      </Stack>

      {loading ? (
        <Stack spacing={1.25}>
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} variant="rounded" height={58} sx={{ borderRadius: radius.md }} />
          ))}
        </Stack>
      ) : sessoes.length === 0 ? (
        <Box
          sx={{
            py: 3.5,
            px: 2,
            borderRadius: radius.md,
            bgcolor: colors.tealGhost,
            border: `1px dashed ${colors.tealLight}`,
            textAlign: 'center',
          }}
        >
          <HistoryOutlinedIcon sx={{ fontSize: 32, color: colors.tealSoft, mb: 0.5 }} />
          <Typography sx={{ fontSize: 13.5, fontWeight: 600, color: colors.ink }}>
            Nenhuma sessão registrada ainda
          </Typography>
          <Typography sx={{ fontSize: 12.5, color: colors.muted, mt: 0.25 }}>
            Suas leituras online e downloads aparecerão aqui automaticamente.
          </Typography>
        </Box>
      ) : (
        <Stack spacing={1}>
          {sessoes.slice(0, 6).map((item) => {
            const isDownload = item.tipoAcesso === 'DOWNLOAD';
            return (
              <ButtonBase
                key={item.id}
                onClick={() => navigate(`/material/${item.materialId}`)}
                sx={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'flex-start',
                  gap: 1.5,
                  p: 1.25,
                  borderRadius: radius.md,
                  border: `1px solid ${colors.restBorder}`,
                  textAlign: 'left',
                  transition: 'all 0.15s ease',
                  '&:hover': {
                    bgcolor: colors.tealGhost,
                    borderColor: colors.tealLight,
                  },
                }}
              >
                <Box
                  sx={{
                    width: 34,
                    height: 34,
                    borderRadius: '9px',
                    bgcolor: isDownload ? '#EAF0F2' : colors.tealSurface,
                    color: isDownload ? colors.info : colors.tealDeep,
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                  }}
                >
                  {isDownload ? (
                    <FileDownloadOutlinedIcon sx={{ fontSize: 18 }} />
                  ) : (
                    <VisibilityOutlinedIcon sx={{ fontSize: 18 }} />
                  )}
                </Box>

                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography noWrap sx={{ fontSize: 13.5, fontWeight: 600, color: colors.ink }}>
                    {item.materialTitulo || item.titulo}
                  </Typography>
                  <Typography sx={{ fontSize: 11.5, color: colors.muted }}>
                    {formatarDataSessao(item.dataAcesso)}
                  </Typography>
                </Box>

                <Chip
                  size="small"
                  label={isDownload ? 'Download' : 'Leitura'}
                  sx={{
                    height: 22,
                    fontSize: 10.5,
                    fontWeight: 700,
                    bgcolor: isDownload ? colors.info : colors.tealGhost,
                    color: isDownload ? colors.white : colors.tealDeep,
                    border: isDownload ? 'none' : `1px solid ${colors.tealLight}`,
                  }}
                />
              </ButtonBase>
            );
          })}
        </Stack>
      )}
    </Paper>
  );
}
