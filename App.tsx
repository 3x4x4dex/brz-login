
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from './supabaseClient';
import { ClientData, EconomicReport, WithdrawRequest, AuthUser, SiteUser } from './types';
import { RichCard } from './components/RichCard';
import { StatsPanel } from './components/StatsPanel';
import { AdminPanel } from './components/AdminPanel';
import { LoginModal } from './components/LoginModal';
import { PlayerDashboard } from './components/PlayerDashboard';
import { generateEconomicReport } from './services/geminiService';
import { 
  ShieldAlert, 
  RefreshCw, 
  TrendingUp, 
  UserCheck, 
  Database, 
  Settings, 
  LayoutDashboard,
  LogOut,
  Lock,
  Wallet,
  LayoutGrid,
  Coins
} from 'lucide-react';

const ADMIN_EMAIL = 'criativelias@gmail.com';

const App: React.FC = () => {
  const [view, setView] = useState<'forbes' | 'admin' | 'player_dashboard'>('forbes');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [clients, setClients] = useState<ClientData[]>([]);
  const [report, setReport] = useState<EconomicReport | null>(null);
  const [withdraws, setWithdraws] = useState<WithdrawRequest[]>([]);
  const [playerHistory, setPlayerHistory] = useState<WithdrawRequest[]>([]);
  const [siteUser, setSiteUser] = useState<SiteUser | null>(null);
  
  // Auth State
  const [user, setUser] = useState<AuthUser | null>(() => {
    const saved = localStorage.getItem('brz_auth');
    return saved ? JSON.parse(saved) : null;
  });
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);

  // Linkado: Dados do jogador logado se houver mta_login correspondente
  const playerStats = useMemo(() => {
    if (!user || !user.mta_login) return null;
    return clients.find(c => c.user === user.mta_login);
  }, [user, clients]);

  const processRealData = (rawData: any[]): ClientData[] => {
    return rawData.map((item) => {
      const wealth = Number(item.rus || 0);
      return {
        ...item,
        id: item.id || Math.random().toString(36).substr(2, 9),
        user: item.user || "Cidadão Anonimizado",
        rus: wealth,
        total_wealth: wealth,
        job: "Elite Bancária"
      };
    });
  };

  const fetchWithdraws = async () => {
    if (!user) return;
    
    try {
      if (user.role === 'admin') {
        const { data, error } = await supabase
          .from('withdraw_requests')
          .select('*')
          .eq('status', 'pending')
          .order('id', { ascending: false });
        
        if (error) {
           console.warn("Aviso na busca de saques admin:", error.message);
        } else {
           setWithdraws(data || []);
        }
      }

      if (user.mta_login) {
        const { data, error } = await supabase
          .from('withdraw_requests')
          .select('*')
          .eq('mta_login', user.mta_login)
          .order('created_at', { ascending: false });
        
        if (error) {
           console.warn("Aviso na busca de saques jogador:", error.message);
        } else {
           setPlayerHistory(data || []);
        }
      }
    } catch (err) {
      console.error("Erro crítico ao carregar saques:", err);
    }
  };

  const fetchSiteUser = async () => {
    if (!user || user.role !== 'player') return;
    try {
      const { data, error } = await supabase
        .from('site_users')
        .select('*')
        .eq('email', user.email)
        .single();
      
      if (error) throw error;
      setSiteUser(data);
    } catch (err) {
      console.error("Erro ao carregar SiteUser:", err);
    }
  };

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: sbError } = await supabase
        .from('bank_clients')
        .select('id, user, rus');

      if (sbError) throw sbError;
      
      if (data && data.length > 0) {
        const processed = processRealData(data);
        const sorted = processed.sort((a, b) => b.total_wealth - a.total_wealth).slice(0, 20);
        setClients(sorted);
        
        try {
          const aiReport = await generateEconomicReport(sorted);
          setReport(aiReport);
        } catch (aiErr) {
          console.error("AI Insight Error:", aiErr);
        }
      }

      await fetchWithdraws();
      await fetchSiteUser();

    } catch (err: any) {
      console.error("Erro Supabase:", err);
      setError(`Erro de conexão: ${err.message}`);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleLoginSuccess = (authUser: AuthUser) => {
    setUser(authUser);
    localStorage.setItem('brz_auth', JSON.stringify(authUser));
  };

  const handleLogout = () => {
    setUser(null);
    setSiteUser(null);
    localStorage.removeItem('brz_auth');
    setView('forbes');
  };

  const toggleAdminView = () => {
    if (!user) {
      setIsLoginModalOpen(true);
      return;
    }
    
    if (user.role !== 'admin') {
      alert("Acesso restrito à administração.");
      return;
    }

    setView(view === 'admin' ? 'forbes' : 'admin');
  };

  const togglePlayerView = () => {
    if (!user) {
      setIsLoginModalOpen(true);
      return;
    }
    setView(view === 'player_dashboard' ? 'forbes' : 'player_dashboard');
  };

  return (
    <div className="min-h-screen bg-[#0a0a0b] text-slate-200 selection:bg-emerald-500/30">
      <header className="sticky top-0 z-50 border-b border-white/5 bg-[#0a0a0b]/80 backdrop-blur-xl">
        <div className="mx-auto max-w-7xl px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-emerald-600 flex items-center justify-center shadow-lg shadow-emerald-600/20">
              <UserCheck className="text-white" size={24} />
            </div>
            <div className="cursor-pointer" onClick={() => setView('forbes')}>
              <h1 className="text-xl font-black tracking-tighter text-white uppercase italic leading-tight">
                BRz RP <span className="text-emerald-500">FORBES</span>
              </h1>
              <p className="text-[10px] uppercase tracking-[0.2em] font-bold text-slate-500">
                Official Network Dashboard
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            {user && (siteUser?.coins !== undefined || playerStats) && (
              <div className="hidden lg:flex items-center gap-6 mr-6 px-6 py-2 bg-white/5 border border-white/10 rounded-2xl animate-in zoom-in duration-500">
                {siteUser && (
                   <div className="flex items-center gap-3 pr-6 border-r border-white/10">
                    <Coins className="text-yellow-500" size={16} />
                    <div>
                      <p className="text-[9px] uppercase font-black text-slate-500 tracking-widest leading-none mb-1">Coins</p>
                      <p className="text-sm font-black text-white">R$ {siteUser.coins?.toLocaleString()}</p>
                    </div>
                  </div>
                )}
                {playerStats && (
                  <div className="flex items-center gap-3">
                    <Wallet className="text-emerald-400" size={16} />
                    <div>
                      <p className="text-[9px] uppercase font-black text-slate-500 tracking-widest leading-none mb-1">Rus</p>
                      <p className="text-sm font-black text-white">R$ {playerStats.rus?.toLocaleString()}</p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {user ? (
              <div className="flex items-center gap-3 mr-4">
                <div className="flex flex-col items-end mr-2">
                   <button 
                     onClick={togglePlayerView}
                     className={`text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full border transition-all ${
                       view === 'player_dashboard' ? 'bg-emerald-600 border-emerald-500 text-white' : 'text-slate-500 border-white/10 hover:border-emerald-500/50 hover:text-emerald-400'
                     }`}
                   >
                     Meu Portal
                   </button>
                </div>

                <div className="text-right hidden sm:block">
                  <p className="text-[10px] font-black uppercase text-emerald-500 tracking-widest leading-none mb-1">{user.role}</p>
                  <p className="text-[11px] font-bold text-slate-400 truncate max-w-[120px]">{user.mta_login || user.email}</p>
                </div>
                <button onClick={handleLogout} className="p-2.5 rounded-xl bg-white/5 hover:bg-red-500/10 hover:text-red-400 transition-all border border-white/10">
                  <LogOut size={18} />
                </button>
              </div>
            ) : null}

            {!user ? (
              <button 
                onClick={() => setIsLoginModalOpen(true)}
                className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-600 border-emerald-500 text-white shadow-lg shadow-emerald-600/20 hover:scale-105 transition-all text-xs font-bold uppercase tracking-widest"
              >
                <Lock size={14} /> Acesso Jogador
              </button>
            ) : (
              user.role === 'admin' && (
                <button 
                  onClick={toggleAdminView}
                  className={`p-2.5 rounded-xl transition-all border ${
                    view === 'admin' ? 'bg-white/10 border-white/20 text-white' : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
                  }`}
                  title="Painel Administrativo"
                >
                  <Settings size={18} />
                </button>
              )
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8">
        {error && (
          <div className="mb-12 p-8 bg-red-500/5 border border-red-500/20 rounded-3xl flex flex-col items-center text-center gap-4">
            <ShieldAlert size={48} className="text-red-500 opacity-50" />
            <p className="text-sm text-red-400/70 max-w-md">{error}</p>
          </div>
        )}

        {loading ? (
          <div className="flex flex-col items-center justify-center py-40 space-y-4">
            <RefreshCw size={64} className="animate-spin text-emerald-500/10" />
            <p className="text-sm font-bold uppercase tracking-[0.3em] animate-pulse text-slate-500">Sincronizando com Servidor MTA...</p>
          </div>
        ) : view === 'forbes' ? (
          <>
            {report && (
              <div className="mb-12 relative overflow-hidden rounded-3xl bg-gradient-to-r from-emerald-500/[0.03] to-blue-500/[0.03] border border-white/5 p-8">
                <div className="flex items-center gap-3 mb-6">
                  <TrendingUp size={20} className="text-emerald-400" />
                  <span className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-400">Financial Insight</span>
                </div>
                <p className="text-2xl font-light leading-relaxed text-slate-100 italic mb-8">"{report.summary}"</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-white/5 rounded-2xl p-5 border border-white/5">
                    <span className="block text-[10px] uppercase font-bold text-slate-500 mb-2">Trend Dominante</span>
                    <span className="text-lg font-bold text-white">{report.topTrend}</span>
                  </div>
                  <div className="bg-white/5 rounded-2xl p-5 border border-white/5">
                    <span className="block text-[10px] uppercase font-bold text-slate-500 mb-2">Concentração</span>
                    <span className="text-lg font-bold text-white">{report.inequalityScore}</span>
                  </div>
                </div>
              </div>
            )}

            <div className="mb-20">
               <h2 className="text-center text-[10px] font-black uppercase tracking-[0.5em] text-emerald-500 mb-8 opacity-50">Principais Acionistas</h2>
               <div className="max-w-xl mx-auto transform hover:scale-[1.02] transition-transform duration-700">
                  <RichCard client={clients[0]} rank={1} />
               </div>
            </div>

            <StatsPanel data={clients} />

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-20">
              {clients.slice(1).map((client, index) => (
                <RichCard key={String(client.id)} client={client} rank={index + 2} />
              ))}
            </div>
          </>
        ) : view === 'admin' ? (
          <AdminPanel requests={withdraws} onUpdate={fetchData} />
        ) : (
          user && <PlayerDashboard user={user} stats={playerStats} history={playerHistory} siteUser={siteUser} onRefresh={fetchData} />
        )}
      </main>

      <LoginModal isOpen={isLoginModalOpen} onClose={() => setIsLoginModalOpen(false)} onLoginSuccess={handleLoginSuccess} />
    </div>
  );
};

export default App;
