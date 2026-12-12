import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  ButtonBase,
  Chip,
  Paper,
  Skeleton,
  Stack,
  Typography,
} from '@mui/material';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import AutoAwesomeOutlinedIcon from '@mui/icons-material/AutoAwesomeOutlined';
import AutoStoriesOutlinedIcon from '@mui/icons-material/AutoStoriesOutlined';
import FavoriteBorderOutlinedIcon from '@mui/icons-material/FavoriteBorderOutlined';
import LibraryBooksOutlinedIcon from '@mui/icons-material/LibraryBooksOutlined';
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { AppHeader } from '@/components/layout/AppHeader';
import { AppDrawer } from '@/components/layout/AppDrawer';
import { listarMateriais } from '@/services/material.service';
import { listarHistorico } from '@/services/historico.service';
import { listarFavoritos } from '@/services/leitura.service';
import { colors, radius, shadows } from '@/theme/tokens';
import BookCard from './components/BookCard';
import ContinueReadingBanner from './components/ContinueReadingBanner';
import RecentSessionsCard from './components/RecentSessionsCard';
import {
  extrairLivrosLidos,
  formatarDataSessao,
  gerarRecomendados,
} from './utils/homeHelpers';

function SectionHeader({ icon, titulo, subtitulo, actionLabel, onAction }) {
  return (
    <Stack
      direction={{ xs: 'column', sm: 'row' }}
      justifyContent="space-between"
      alignItems={{ sm: 'flex-end' }}
      spacing={1}
      sx={{ mb: 2 }}
    >
      <Stack direction="row" spacing={1.25} alignItems="center">
        <Box
          sx={{
            width: 36,
            height: 36,
            borderRadius: '10px',
            bgcolor: colors.white,
            border: `1px solid ${colors.restBorder}`,
            color: colors.tealDeep,
            display: 'grid',
            placeItems: 'center',
            flexShrink: 0,
          }}
        >
          {icon}
        </Box>
        <Box>
          <Typography
            component="h2"
            sx={{ fontSize: '1.2rem', fontWeight: 700, color: colors.ink, lineHeight: 1.2, m: 0 }}
          >
            {titulo}
          </Typography>
          {subtitulo && (
            <Typography sx={{ fontSize: 13, color: colors.muted }}>
              {subtitulo}
            </Typography>
          )}
        </Box>
      </Stack>

      {actionLabel && onAction && (
        <Button
          size="small"
          endIcon={<ArrowForwardIcon sx={{ fontSize: 16 }} />}
          onClick={onAction}
          sx={{ color: colors.tealDeep, fontWeight: 600, alignSelf: { xs: 'flex-start', sm: 'auto' } }}
        >
          {actionLabel}
        </Button>
      )}
    </Stack>
  );
}

const Home = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [searchValue, setSearchValue] = useState('');
  const [disciplinaSelecionada, setDisciplinaSelecionada] = useState('');
  const [materiais, setMateriais] = useState([]);
  const [historico, setHistorico] = useState([]);
  const [favoritos, setFavoritos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [erroAcervo, setErroAcervo] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  useEffect(() => {
    let ativo = true;

    const carregar = async () => {
      try {
        const [listaMateriais, respHistorico, listaFavoritos] = await Promise.all([
          listarMateriais().catch(() => null),
          user ? listarHistorico({ page: 0, size: 20 }).catch(() => ({ content: [] })) : Promise.resolve({ content: [] }),
          user ? listarFavoritos().catch(() => []) : Promise.resolve([]),
        ]);

        if (!ativo) return;

        if (listaMateriais === null) {
          setErroAcervo(true);
          setMateriais([]);
        } else {
          setErroAcervo(false);
          setMateriais(Array.isArray(listaMateriais) ? listaMateriais : []);
        }

        const itensHistorico = Array.isArray(respHistorico?.content) ? respHistorico.content : [];
        setHistorico(itensHistorico);
        setFavoritos(Array.isArray(listaFavoritos) ? listaFavoritos : []);
      } finally {
        if (ativo) setLoading(false);
      }
    };

    carregar();
    return () => {
      ativo = false;
    };
  }, [user]);

  const mapaMateriais = useMemo(
    () => new Map(materiais.map((m) => [m.id, m])),
    [materiais]
  );

  const idsFavoritos = useMemo(
    () => new Set(favoritos.map((f) => f.material?.id).filter(Boolean)),
    [favoritos]
  );

  const livrosLidos = useMemo(
    () => extrairLivrosLidos(historico, mapaMateriais),
    [historico, mapaMateriais]
  );

  const ultimoLivro = livrosLidos[0] || null;

  const recomendados = useMemo(
    () => gerarRecomendados(materiais, livrosLidos, favoritos, 4),
    [materiais, livrosLidos, favoritos]
  );

  // Disciplinas existentes no acervo para filtros rápidos na vitrine
  const disciplinasAcervo = useMemo(() => {
    const nomes = new Set();
    materiais.forEach((m) => (m.disciplinas || []).forEach((d) => d?.nome && nomes.add(d.nome)));
    return [...nomes].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [materiais]);

  const termoBusca = searchValue.trim().toLowerCase();

  const resultadosBusca = useMemo(() => {
    if (!termoBusca) return [];
    return materiais.filter((m) =>
      [
        m.titulo,
        m.autor,
        m.generoLiterario,
        m.resumo,
        ...(m.disciplinas || []).map((d) => d.nome),
      ].some((campo) => campo?.toLowerCase().includes(termoBusca))
    );
  }, [materiais, termoBusca]);

  const acervoVitrine = useMemo(() => {
    const filtrados = disciplinaSelecionada
      ? materiais.filter((m) =>
          (m.disciplinas || []).some((d) => d.nome === disciplinaSelecionada)
        )
      : materiais;
    return filtrados.slice(0, 6);
  }, [materiais, disciplinaSelecionada]);

  const primeiroNome = user?.nome?.split(' ')[0] ?? 'visitante';

  return (
    <Box sx={{ display: 'flex', width: '100%', minHeight: '100vh', backgroundColor: colors.tealSurface }}>
      <AppDrawer perfil={user?.perfil} onLogout={handleLogout} />

      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <AppHeader
          user={user}
          searchValue={searchValue}
          onSearchChange={(e) => setSearchValue(e.target.value)}
        />

        <Box component="main" sx={{ flex: 1, p: { xs: '20px 16px', md: '28px 32px' } }}>
          <Stack spacing={4} sx={{ maxWidth: 1360, mx: 'auto' }}>
            {/* 1. Banner de boas-vindas + O que você está vendo agora */}
            <ContinueReadingBanner
              primeiroNome={primeiroNome}
              logado={Boolean(user)}
              ultimoLivro={ultimoLivro}
              totalLidos={livrosLidos.length}
              totalFavoritos={favoritos.length}
              totalAcervo={materiais.length}
              loading={loading}
            />

            {erroAcervo && (
              <Alert severity="warning" sx={{ borderRadius: radius.md }}>
                Não foi possível carregar o acervo agora. Verifique se o backend está em execução.
              </Alert>
            )}

            {/* Busca instantânea (quando o usuário digita no SearchField do header) */}
            {termoBusca && (
              <Box component="section">
                <SectionHeader
                  icon={<LibraryBooksOutlinedIcon fontSize="small" />}
                  titulo={`Resultados para "${searchValue.trim()}"`}
                  subtitulo={`${resultadosBusca.length} material(is) encontrado(s) no acervo`}
                  actionLabel="Limpar busca"
                  onAction={() => setSearchValue('')}
                />
                {resultadosBusca.length === 0 ? (
                  <Paper
                    elevation={0}
                    sx={{
                      p: 4,
                      textAlign: 'center',
                      borderRadius: '16px',
                      border: `1px dashed ${colors.restBorder}`,
                      bgcolor: colors.white,
                    }}
                  >
                    <Typography sx={{ fontWeight: 700, color: colors.ink }}>
                      Nenhuma obra encontrada para "{searchValue.trim()}"
                    </Typography>
                    <Typography sx={{ fontSize: 13.5, color: colors.muted, mt: 0.5, mb: 2 }}>
                      Tente outro termo ou use os filtros avançados do acervo.
                    </Typography>
                    <Button variant="outlined" onClick={() => navigate('/acervo')}>
                      Abrir busca avançada
                    </Button>
                  </Paper>
                ) : (
                  <Box
                    sx={{
                      display: 'grid',
                      gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)', lg: 'repeat(4, 1fr)' },
                      gap: 2,
                    }}
                  >
                    {resultadosBusca.slice(0, 8).map((m) => (
                      <BookCard
                        key={m.id}
                        material={m}
                        favorito={idsFavoritos.has(m.id)}
                      />
                    ))}
                  </Box>
                )}
              </Box>
            )}

            {/* 2. Livros que você já leu / Retomar leituras */}
            {user && (loading || livrosLidos.length > 0) && (
              <Box component="section">
                <SectionHeader
                  icon={<AutoStoriesOutlinedIcon fontSize="small" />}
                  titulo="Suas leituras recentes"
                  subtitulo="Obras que você abriu ou baixou recentemente"
                  actionLabel="Ver histórico completo"
                  onAction={() => navigate('/historico')}
                />

                {loading ? (
                  <Box
                    sx={{
                      display: 'grid',
                      gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' },
                      gap: 2,
                    }}
                  >
                    {[0, 1, 2, 3].map((i) => (
                      <Skeleton key={i} variant="rounded" height={280} sx={{ borderRadius: '16px' }} />
                    ))}
                  </Box>
                ) : (
                  <Box
                    sx={{
                      display: 'grid',
                      gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' },
                      gap: 2,
                    }}
                  >
                    {livrosLidos.slice(0, 4).map((livro) => (
                      <BookCard
                        key={livro.id}
                        material={livro}
                        badge={livro.tipoAcesso === 'DOWNLOAD' ? 'Baixado' : 'Lendo'}
                        subtituloExtra={formatarDataSessao(livro.ultimoAcesso)}
                        ctaLabel="Retomar leitura"
                        favorito={idsFavoritos.has(livro.id)}
                      />
                    ))}
                  </Box>
                )}
              </Box>
            )}

            {/* 3. Recomendados para você */}
            {(loading || recomendados.length > 0) && (
              <Box component="section">
                <SectionHeader
                  icon={<AutoAwesomeOutlinedIcon fontSize="small" />}
                  titulo="Recomendados para você"
                  subtitulo={
                    livrosLidos.length > 0 || favoritos.length > 0
                      ? 'Sugestões personalizadas com base nas suas disciplinas e gêneros lidos'
                      : 'Seleção de obras em destaque no acervo da biblioteca'
                  }
                  actionLabel="Explorar acervo"
                  onAction={() => navigate('/acervo')}
                />

                {loading ? (
                  <Box
                    sx={{
                      display: 'grid',
                      gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' },
                      gap: 2,
                    }}
                  >
                    {[0, 1, 2, 3].map((i) => (
                      <Skeleton key={i} variant="rounded" height={280} sx={{ borderRadius: '16px' }} />
                    ))}
                  </Box>
                ) : (
                  <Box
                    sx={{
                      display: 'grid',
                      gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' },
                      gap: 2,
                    }}
                  >
                    {recomendados.map((obra) => (
                      <BookCard
                        key={obra.id}
                        material={obra}
                        badge={obra.motivoRecomendacao}
                        favorito={idsFavoritos.has(obra.id)}
                      />
                    ))}
                  </Box>
                )}
              </Box>
            )}

            {/* 4. Grid principal: Vitrine do Acervo (esquerda) + Últimas Sessões e Favoritos (direita) */}
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', xl: '1.65fr 1fr' },
                gap: 3,
                alignItems: 'start',
              }}
            >
              {/* Coluna esquerda: Explorar o Acervo */}
              <Box component="section">
                <SectionHeader
                  icon={<LibraryBooksOutlinedIcon fontSize="small" />}
                  titulo="Explorar o acervo"
                  subtitulo="Navegue rapidamente pelas obras disponíveis na biblioteca"
                  actionLabel="Ver todo o acervo"
                  onAction={() => navigate('/acervo')}
                />

                {disciplinasAcervo.length > 0 && (
                  <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 2 }}>
                    <Chip
                      label="Todas"
                      clickable
                      onClick={() => setDisciplinaSelecionada('')}
                      sx={{
                        fontWeight: 600,
                        bgcolor: disciplinaSelecionada === '' ? colors.tealPrimary : colors.white,
                        color: disciplinaSelecionada === '' ? colors.white : colors.ink,
                        border: `1px solid ${disciplinaSelecionada === '' ? colors.tealPrimary : colors.restBorder}`,
                        '&:hover': {
                          bgcolor: disciplinaSelecionada === '' ? colors.tealMid : colors.tealGhost,
                        },
                      }}
                    />
                    {disciplinasAcervo.map((nome) => {
                      const ativo = disciplinaSelecionada === nome;
                      return (
                        <Chip
                          key={nome}
                          label={nome}
                          clickable
                          onClick={() => setDisciplinaSelecionada(ativo ? '' : nome)}
                          sx={{
                            fontWeight: 600,
                            bgcolor: ativo ? colors.tealPrimary : colors.white,
                            color: ativo ? colors.white : colors.ink,
                            border: `1px solid ${ativo ? colors.tealPrimary : colors.restBorder}`,
                            '&:hover': {
                              bgcolor: ativo ? colors.tealMid : colors.tealGhost,
                            },
                          }}
                        />
                      );
                    })}
                  </Stack>
                )}

                {loading ? (
                  <Box
                    sx={{
                      display: 'grid',
                      gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' },
                      gap: 2,
                    }}
                  >
                    {[0, 1, 2].map((i) => (
                      <Skeleton key={i} variant="rounded" height={280} sx={{ borderRadius: '16px' }} />
                    ))}
                  </Box>
                ) : acervoVitrine.length === 0 ? (
                  <Paper
                    elevation={0}
                    sx={{
                      p: 5,
                      textAlign: 'center',
                      borderRadius: '16px',
                      border: `1px dashed ${colors.restBorder}`,
                      bgcolor: colors.white,
                    }}
                  >
                    <MenuBookOutlinedIcon sx={{ fontSize: 44, color: colors.tealLight, mb: 1 }} />
                    <Typography sx={{ fontWeight: 700, color: colors.ink }}>
                      Nenhum material disponível no acervo
                    </Typography>
                    <Typography sx={{ fontSize: 13.5, color: colors.muted, mt: 0.5 }}>
                      Assim que novos materiais forem cadastrados, eles aparecerão aqui.
                    </Typography>
                  </Paper>
                ) : (
                  <Box
                    sx={{
                      display: 'grid',
                      gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' },
                      gap: 2,
                    }}
                  >
                    {acervoVitrine.map((m) => (
                      <BookCard
                        key={m.id}
                        material={m}
                        favorito={idsFavoritos.has(m.id)}
                      />
                    ))}
                  </Box>
                )}
              </Box>

              {/* Coluna direita: Últimas Sessões + Favoritos */}
              <Stack spacing={3}>
                <RecentSessionsCard
                  sessoes={historico}
                  loading={loading}
                  logado={Boolean(user)}
                />

                {user && (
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
                    <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1} sx={{ mb: 2, width: '100%' }}>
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
                            flexShrink: 0,
                          }}
                        >
                          <FavoriteBorderOutlinedIcon fontSize="small" />
                        </Box>
                        <Box>
                          <Typography sx={{ fontWeight: 700, fontSize: 15.5, color: colors.ink, lineHeight: 1.2 }}>
                            Seus favoritos
                          </Typography>
                          <Typography sx={{ fontSize: 12, color: colors.muted }}>
                            Obras salvas para acesso rápido
                          </Typography>
                        </Box>
                      </Stack>

                      <Button
                        size="small"
                        endIcon={<ArrowForwardIcon sx={{ fontSize: 15 }} />}
                        onClick={() => navigate('/favoritos')}
                        sx={{ color: colors.tealDeep, fontWeight: 600, fontSize: 12.5, whiteSpace: 'nowrap', flexShrink: 0 }}
                      >
                        Ver todos
                      </Button>
                    </Stack>

                    {loading ? (
                      <Stack spacing={1}>
                        {[0, 1].map((i) => (
                          <Skeleton key={i} variant="rounded" height={54} sx={{ borderRadius: radius.md }} />
                        ))}
                      </Stack>
                    ) : favoritos.length === 0 ? (
                      <Box
                        sx={{
                          py: 3,
                          px: 2,
                          borderRadius: radius.md,
                          bgcolor: colors.tealGhost,
                          border: `1px dashed ${colors.tealLight}`,
                          textAlign: 'center',
                        }}
                      >
                        <Typography sx={{ fontSize: 13, fontWeight: 600, color: colors.ink }}>
                          Nenhum favorito salvo ainda
                        </Typography>
                        <Typography sx={{ fontSize: 12, color: colors.muted, mt: 0.25 }}>
                          Toque no coração durante a leitura para guardar suas obras preferidas aqui.
                        </Typography>
                      </Box>
                    ) : (
                      <Stack spacing={1}>
                        {favoritos.slice(0, 4).map(({ id, material }) => (
                          <ButtonBase
                            key={id}
                            onClick={() => navigate(`/material/${material.id}`)}
                            sx={{
                              width: '100%',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'flex-start',
                              gap: 1.5,
                              p: 1,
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
                            {material.capaUrl ? (
                              <Box
                                component="img"
                                src={material.capaUrl}
                                alt={`Capa de ${material.titulo}`}
                                sx={{
                                  width: 36,
                                  height: 48,
                                  objectFit: 'cover',
                                  borderRadius: '6px',
                                  flexShrink: 0,
                                }}
                              />
                            ) : (
                              <Box
                                sx={{
                                  width: 36,
                                  height: 48,
                                  borderRadius: '6px',
                                  bgcolor: colors.tealSurface,
                                  color: colors.tealDeep,
                                  display: 'grid',
                                  placeItems: 'center',
                                  flexShrink: 0,
                                }}
                              >
                                <MenuBookOutlinedIcon sx={{ fontSize: 18 }} />
                              </Box>
                            )}
                            <Box sx={{ minWidth: 0, flex: 1 }}>
                              <Typography noWrap sx={{ fontSize: 13.5, fontWeight: 600, color: colors.ink }}>
                                {material.titulo}
                              </Typography>
                              <Typography noWrap sx={{ fontSize: 12, color: colors.muted }}>
                                {material.autor || 'Autor não informado'}
                              </Typography>
                            </Box>
                            <ArrowForwardIcon sx={{ fontSize: 16, color: colors.tealPrimary }} />
                          </ButtonBase>
                        ))}
                      </Stack>
                    )}
                  </Paper>
                )}
              </Stack>
            </Box>
          </Stack>
        </Box>
      </Box>
    </Box>
  );
};

export default Home;
