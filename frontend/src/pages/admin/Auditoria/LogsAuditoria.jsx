import { useState } from 'react';
import {
  Alert, Box, Button, Chip, FormControl, FormControlLabel, IconButton, InputAdornment, InputLabel,
  MenuItem, Paper, Select, Skeleton, Stack, Switch, Table, TableBody, TableCell, TableContainer,
  TableHead, TablePagination, TableRow, TextField, Tooltip, Typography
} from '@mui/material';
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined';
import RefreshOutlinedIcon from '@mui/icons-material/RefreshOutlined';
import RestartAltOutlinedIcon from '@mui/icons-material/RestartAltOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import { useLogsAuditoria } from '@/hooks/useLogsAuditoria';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { ENTIDADES, EVENTOS, eventoDe } from './logs/eventosAuditoria';
import { colors, radius } from '@/theme/tokens';

const FILTROS_VAZIOS = { busca: '', tipo: '', entidade: '', inicio: '', fim: '' };

const formatoDataHora = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'medium' });
const formatoHora = new Intl.DateTimeFormat('pt-BR', { timeStyle: 'medium' });

/**
 * Logs da aplicação (somente administrador): quem fez o quê e quando —
 * cadastros e alterações de usuários, mudanças de perfil e movimentações
 * no acervo. A tabela carrega sozinha e, por padrão, se atualiza a cada 20 s.
 */
export default function LogsAuditoria() {
  const [filtros, setFiltros] = useState(FILTROS_VAZIOS);
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);
  const [autoRefresh, setAutoRefresh] = useState(true);

  // O texto da busca só é enviado depois de uma pausa na digitação.
  const buscaAplicada = useDebouncedValue(filtros.busca, 400);

  const { dados, loading, error, atualizadoEm, recarregar } = useLogsAuditoria({
    filtros: { ...filtros, busca: buscaAplicada },
    page,
    size,
    autoRefresh,
  });

  const linhas = dados?.content ?? [];
  const total = dados?.page?.totalElements ?? 0;
  const filtrosAtivos = Object.values(filtros).some((v) => v !== '');

  // Qualquer mudança de filtro volta para a primeira página.
  const atualizarFiltro = (campo) => (e) => {
    setFiltros((f) => ({ ...f, [campo]: e.target.value }));
    setPage(0);
  };

  const limpar = () => {
    setFiltros(FILTROS_VAZIOS);
    setPage(0);
  };

  return (
    <Box sx={{ p: { xs: 2, md: 4 }, maxWidth: 1200, mx: 'auto' }}>
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={2} sx={{ mb: 3 }}>
        <Box>
          <Typography component="h1" sx={{ fontSize: '1.75rem', fontWeight: 700, color: colors.ink, letterSpacing: '-0.015em' }}>
            Logs da aplicação
          </Typography>
          <Typography sx={{ color: colors.muted, fontSize: 14 }}>
            Acompanhe cadastros, alterações de perfil e movimentações do acervo.
          </Typography>
        </Box>

        <Stack direction="row" alignItems="center" spacing={1}>
          {atualizadoEm && (
            <Typography sx={{ color: colors.muted, fontSize: 13 }}>
              Atualizado às {formatoHora.format(atualizadoEm)}
            </Typography>
          )}
          <Tooltip title="Atualizar agora">
            <IconButton aria-label="Atualizar agora" onClick={recarregar}>
              <RefreshOutlinedIcon />
            </IconButton>
          </Tooltip>
          <FormControlLabel
            control={<Switch checked={autoRefresh} onChange={(e) => setAutoRefresh(e.target.checked)} />}
            label="Atualizar sozinho"
          />
        </Stack>
      </Stack>

      <Paper elevation={0} sx={{ p: 2, mb: 2, borderRadius: radius.card, border: `1px solid ${colors.restBorder}` }}>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '2fr 1.2fr 1fr' }, gap: 2 }}>
          <TextField
            size="small"
            label="Buscar na descrição ou no responsável"
            value={filtros.busca}
            onChange={atualizarFiltro('busca')}
            slotProps={{
              input: { startAdornment: <InputAdornment position="start"><SearchOutlinedIcon fontSize="small" /></InputAdornment> },
            }}
          />
          <FormControl size="small">
            <InputLabel id="filtro-tipo">Tipo de evento</InputLabel>
            <Select labelId="filtro-tipo" label="Tipo de evento" value={filtros.tipo} onChange={atualizarFiltro('tipo')}>
              <MenuItem value="">Todos</MenuItem>
              {Object.entries(EVENTOS).map(([codigo, { rotulo }]) => (
                <MenuItem key={codigo} value={codigo}>{rotulo}</MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControl size="small">
            <InputLabel id="filtro-entidade">Registro</InputLabel>
            <Select labelId="filtro-entidade" label="Registro" value={filtros.entidade} onChange={atualizarFiltro('entidade')}>
              <MenuItem value="">Todos</MenuItem>
              {Object.entries(ENTIDADES).map(([codigo, rotulo]) => (
                <MenuItem key={codigo} value={codigo}>{rotulo}</MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }} sx={{ mt: 2 }}>
          <TextField
            size="small"
            type="date"
            label="De"
            value={filtros.inicio}
            onChange={atualizarFiltro('inicio')}
            slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: filtros.fim || undefined } }}
          />
          <TextField
            size="small"
            type="date"
            label="Até"
            value={filtros.fim}
            onChange={atualizarFiltro('fim')}
            slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: filtros.inicio || undefined } }}
          />
          <Box sx={{ flex: 1 }} />
          <Button startIcon={<RestartAltOutlinedIcon />} onClick={limpar} disabled={!filtrosAtivos} sx={{ textTransform: 'none' }}>
            Limpar filtros
          </Button>
        </Stack>
      </Paper>

      {error && (
        <Alert
          severity="error"
          sx={{ mb: 2 }}
          action={<Button color="inherit" size="small" onClick={recarregar}>Tentar de novo</Button>}
        >
          {error?.response?.status === 403
            ? 'Você não tem permissão para ver os logs. Apenas administradores têm acesso.'
            : 'Não foi possível carregar os logs.'}
        </Alert>
      )}

      <TableContainer component={Paper} elevation={0} sx={{ borderRadius: radius.card, border: `1px solid ${colors.restBorder}` }}>
        <Table aria-label="Logs da aplicação">
          <TableHead>
            <TableRow>
              <TableCell scope="col" sx={{ whiteSpace: 'nowrap' }}>Data e hora</TableCell>
              <TableCell scope="col">Evento</TableCell>
              <TableCell scope="col">Descrição</TableCell>
              <TableCell scope="col">Responsável</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading && [0, 1, 2, 3, 4].map((i) => (
              <TableRow key={i}>
                <TableCell colSpan={4}><Skeleton variant="text" height={32} /></TableCell>
              </TableRow>
            ))}

            {!loading && linhas.length === 0 && !error && (
              <TableRow>
                <TableCell colSpan={4} align="center" sx={{ py: 6, color: colors.muted }}>
                  <ReceiptLongOutlinedIcon sx={{ fontSize: 40, color: colors.tealLight }} />
                  <Typography sx={{ mt: 1, fontWeight: 600, color: colors.ink }}>Nenhum log encontrado</Typography>
                  <Typography sx={{ fontSize: 14 }}>
                    {filtrosAtivos ? 'Tente alterar ou limpar os filtros.' : 'As ações feitas a partir de agora aparecem aqui.'}
                  </Typography>
                </TableCell>
              </TableRow>
            )}

            {!loading && linhas.map((log) => {
              const evento = eventoDe(log.tipoEvento);
              return (
                <TableRow key={log.id} hover>
                  <TableCell sx={{ whiteSpace: 'nowrap', color: colors.muted }}>
                    {formatoDataHora.format(new Date(log.dataHora))}
                  </TableCell>
                  <TableCell>
                    <Chip label={evento.rotulo} size="small" sx={{ fontWeight: 600, fontSize: '0.75rem', ...evento.estilo }} />
                  </TableCell>
                  <TableCell>
                    <Typography sx={{ fontSize: 14, color: colors.ink }}>{log.descricao}</Typography>
                    {log.entidadeId != null && (
                      <Typography sx={{ fontSize: 12, color: colors.mutedSubtle }}>
                        {ENTIDADES[log.entidade] ?? log.entidade} #{log.entidadeId}
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell>
                    {log.autorNome ? (
                      <>
                        <Typography sx={{ fontSize: 14, color: colors.ink }}>{log.autorNome}</Typography>
                        <Typography sx={{ fontSize: 12, color: colors.mutedSubtle }}>{log.autorEmail}</Typography>
                      </>
                    ) : (
                      <Typography sx={{ fontSize: 14, color: colors.muted }}>Sem usuário logado</Typography>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>

        <TablePagination
          component="div"
          count={total}
          page={page}
          onPageChange={(_, novaPagina) => setPage(novaPagina)}
          rowsPerPage={size}
          onRowsPerPageChange={(e) => {
            setSize(Number(e.target.value));
            setPage(0);
          }}
          rowsPerPageOptions={[10, 20, 50, 100]}
          labelRowsPerPage="Linhas por página"
          labelDisplayedRows={({ from, to, count }) => `${from}–${to} de ${count}`}
        />
      </TableContainer>
    </Box>
  );
}