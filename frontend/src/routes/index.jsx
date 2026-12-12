import { Navigate, Route, Routes } from "react-router-dom";

import Auth from "@/pages/auth/Auth";
import ConfirmarTrocaSenha from "@/pages/auth/ConfirmarTrocaSenha";
import ConfirmarTrocaEmail from "@/pages/auth/ConfirmarTrocaEmail";
import Home from "@/pages/home/Home";
import Favoritos from "@/pages/UserPadrao/favoritos/Favoritos";
import Historico from "@/pages/UserPadrao/historico/Historico";
import Material from "@/pages/UserPadrao/material/Material";
import PerfilUsuario from "@/pages/UserPadrao/perfil/PerfilUser";
import Dashboard from "@/pages/admin/adminDashboard/Dashboard";
import GestaoAcervo from "@/pages/admin/gestaoAcervo/GestaoAcervo";
import GestaoUsuarios from "@/pages/admin/gestaoUsuarios/GestaoUsuarios";
import PageNotFound from "@/pages/PageNotFound/PageNotFound";
import LogsAuditoria from "@/pages/admin/Auditoria/LogsAuditoria";
import { LandingPage } from "@/pages/landing/LandingHome";

import RotasProtegidas from "./RotasProtegidas";
import MeusLivros from "@/pages/UserPadrao/meus-livros/MeusLivros";
import Acervo from "@/pages/Acervo";

export const AppRoutes = () => {
  return (
    <Routes>
      {/* Redirecionamento inicial */}
      <Route path="/home" element={<Home />} />

      {/* Rotas Públicas */}
      <Route path="/login" element={<Auth />} />
      <Route path="/confirmar-troca-senha" element={<ConfirmarTrocaSenha />} />
      <Route path="/confirmar-troca-email" element={<ConfirmarTrocaEmail />} />
      <Route path="/" element={<LandingPage />} />

      {/* Rotas Protegidas - Usuário / Aluno / Professor */}
      <Route element={<RotasProtegidas />}>
        <Route path="/favoritos" element={<Favoritos />} />
        <Route path="/historico" element={<Historico />} />
        <Route path="/materiais" element={<Material />} />
        <Route path="/material/:id" element={<Material />} />
        <Route path="/perfil" element={<PerfilUsuario />} />
        <Route path="/meus-livros" element={< MeusLivros />} />
        <Route path="/acervo" element={<Acervo/>} />
        <Route path="/home" element={< Home />} />
      </Route>

      {/* Rotas Protegidas - Apenas Administrador */}
      <Route element={<RotasProtegidas allowedRoles={["ADMIN"]} />}>
        <Route path="/admin/acervo" element={<GestaoAcervo />} />
        <Route path="/admin/logs" element={<LogsAuditoria />} />
        <Route path="/admin/usuarios" element={<GestaoUsuarios />} />
        <Route path="/admin/estatisticas" element={< Dashboard />} />
      </Route>

      {/* Rota 404 */}
      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};
export default AppRoutes;