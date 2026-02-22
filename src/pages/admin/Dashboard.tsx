import { useAuth } from "@/contexts/AuthContext";

export default function AdminDashboard() {
  const { user, signOut } = useAuth();

  return (
    <div className="dark min-h-screen bg-background text-foreground">
      <header className="border-b border-border px-6 py-4 flex items-center justify-between">
        <h1 className="font-serif text-xl font-semibold">Painel da Dra. Mayra</h1>
        <button onClick={signOut} className="text-sm text-muted-foreground hover:text-foreground transition-colors">
          Sair
        </button>
      </header>
      <main className="p-6">
        <h2 className="text-2xl font-serif font-bold mb-4">Dashboard</h2>
        <p className="text-muted-foreground">Bem-vinda, Dra. Mayra! O painel completo será implementado na Fase 3.</p>
      </main>
    </div>
  );
}
