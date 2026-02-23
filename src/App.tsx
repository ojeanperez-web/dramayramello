import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import Index from "./pages/Index";
import Login from "./pages/Login";
import Cadastro from "./pages/Cadastro";
import AdminLayout from "./pages/admin/AdminLayout";
import AdminDashboard from "./pages/admin/Dashboard";
import Pacientes from "./pages/admin/Pacientes";
import PacienteDetalhe from "./pages/admin/PacienteDetalhe";
import Agenda from "./pages/admin/Agenda";
import Exames from "./pages/admin/Exames";
import Financeiro from "./pages/admin/Financeiro";
import Creditos from "./pages/admin/Creditos";
import PacienteLayout from "./pages/paciente/PacienteLayout";
import PacienteDashboard from "./pages/paciente/Dashboard";
import Agendamento from "./pages/paciente/Agendamento";
import PacienteExames from "./pages/paciente/Exames";
import Historico from "./pages/paciente/Historico";
import Anamnese from "./pages/paciente/Anamnese";
import Amelia from "./pages/paciente/Amelia";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/login" element={<Login />} />
            <Route path="/cadastro" element={<Cadastro />} />
            <Route
              path="/admin"
              element={
                <ProtectedRoute requiredRole="admin">
                  <AdminLayout />
                </ProtectedRoute>
              }
            >
              <Route path="dashboard" element={<AdminDashboard />} />
              <Route path="pacientes" element={<Pacientes />} />
              <Route path="pacientes/:id" element={<PacienteDetalhe />} />
              <Route path="agenda" element={<Agenda />} />
              <Route path="exames" element={<Exames />} />
              <Route path="creditos" element={<Creditos />} />
              <Route path="financeiro" element={<Financeiro />} />
            </Route>
            <Route
              path="/paciente"
              element={
                <ProtectedRoute>
                  <PacienteLayout />
                </ProtectedRoute>
              }
            >
              <Route path="dashboard" element={<PacienteDashboard />} />
              <Route path="anamnese" element={<Anamnese />} />
              <Route path="agendamento" element={<Agendamento />} />
              <Route path="exames" element={<PacienteExames />} />
              <Route path="historico" element={<Historico />} />
              <Route path="amelia" element={<Amelia />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
