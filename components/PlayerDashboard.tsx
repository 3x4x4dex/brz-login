
import React, { useState, useMemo } from 'react';
import { 
  Wallet, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  TrendingUp, 
  Activity,
  Coins,
  Trophy,
  Send,
  Loader2,
  ShieldCheck,
  Calendar,
  Database
} from 'lucide-react';
import { ClientData, WithdrawRequest, AuthUser, SiteUser } from '../types';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, AreaChart, Area, XAxis, YAxis, CartesianGrid } from 'recharts';
import { supabase } from '../supabaseClient';

interface PlayerDashboardProps {
  user: AuthUser;
  stats: ClientData | null;
  history: WithdrawRequest[];
  siteUser: SiteUser | null;
  onRefresh: () => void;
}

export const PlayerDashboard: React.FC<PlayerDashboardProps> = ({ user, stats, history, siteUser, onRefresh }) => {
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [pixKey, setPixKey] = useState('');
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
  };

  const approvedHistory = history.filter(h => h.status === 'approved');
  const totalWithdrawn = approvedHistory.reduce((acc, curr) => acc + curr.amount, 0);

  const statsData = [
    { name: 'Aprovados', value: approvedHistory.length },
    { name: 'Pendentes', value: history.filter(h => h.status === 'pending').length },
    { name: 'Negados', value: history.filter(h => h.status === 'denied').length },
  ];

  const COLORS = ['#10b981', '#f59e0b', '#ef4444'];

  const performanceData = useMemo(() => {
    const last30Days = Array.from({ length: 30 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (29 - i));
      return d.toISOString().split('T')[0];
    });

    const rusHistory = history.filter(h => h.currency_type === 'rus' && h.status === 'approved');
    
    return last30Days.map(date => {
      const dayTotal = rusHistory
        .filter(h => h.created_at?.startsWith(date))
        .reduce((sum, h) => sum + h.amount, 0);
      
      return {
        date: date.split('-').reverse().slice(0, 2).join('/'),
        amount: dayTotal
      };
    });
  }, [history]);

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    if (!siteUser) return;
    
    const amount = parseFloat(withdrawAmount);
    if (isNaN(amount) || amount <= 0) return setMsg({ type: 'error', text: 'Valor inválido.' });
    if (amount > (siteUser.coins || 0)) return setMsg({ type: 'error', text: 'Saldo de Coins insuficiente.' });
    if (!pixKey) return setMsg({ type: 'error', text: 'Informe a chave PIX.' });

    setLoading(true);
    try {
      // Enviamos tanto mta_login quanto user (opcional) para garantir compatibilidade
      const { error: reqError } = await supabase.from('withdraw_requests').insert([{
        mta_login: user.mta_login,
        user: user.mta_login, // Duplicamos para preencher colunas antigas se existirem
        amount,
        pix_key: pixKey,
        currency_type: 'coin',
        status: 'pending'
      }]);

      if (reqError) {
        if (reqError.message.includes('violates not-null constraint')) {
          throw new Error("Erro de Banco de Dados: Uma coluna obrigatória está vazia. Certifique-se de executar o SQL para remover o 'NOT NULL' da coluna 'user'.");
        }
        throw reqError;
      }

      const { error: updateError } = await supabase
        .from('site_users')
        .update({ coins: (siteUser.coins || 0) - amount })
        .eq('id', siteUser.id);

      if (updateError) throw updateError;

      setMsg({ type: 'success', text: 'Solicitação de saque enviada com sucesso!' });
      setWithdrawAmount('');
      setPixKey('');
      onRefresh();
    } catch (err: any) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-gradient-to-br from-amber-500/10 to-amber-900/10 border border-amber-500/20 rounded-[2.5rem] p-8 relative overflow-hidden group">
          <div className="absolute -right-10 -bottom-10 opacity-5 group-hover:scale-110 transition-transform duration-1000">
            <Coins size={280} className="text-amber-500" />
          </div>
          <div className="relative z-10 flex flex-col md:flex-row gap-8 items-center">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-4">
                <div className="h-12 w-12 rounded-2xl bg-amber-500/20 flex items-center justify-center border border-amber-500/30">
                  <Trophy className="text-amber-500" size={24} />
                </div>
                <h3 className="text-xl font-black text-white uppercase italic tracking-tighter">Ranking de <span className="text-amber-500">Premiações</span></h3>
              </div>
              <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 mb-2">Seu Saldo Site Coins</p>
              <h2 className="text-5xl font-black text-white italic tracking-tighter mb-6">
                {formatCurrency(siteUser?.coins || 0)}
              </h2>
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/5 rounded-xl border border-white/10 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                <ShieldCheck size={14} className="text-emerald-500" /> Transações Seguras 3x4x4
              </div>
            </div>
            <div className="w-full md:w-72 bg-black/40 backdrop-blur-md rounded-3xl border border-white/10 p-6">
              <h4 className="text-[10px] font-black text-amber-500 uppercase tracking-widest mb-4">Top Semanal (PIX)</h4>
              <div className="space-y-3">
                <div className="flex justify-between items-center p-3 rounded-xl bg-amber-500/10 border border-amber-500/20">
                  <span className="text-[10px] font-black text-white">01. MAGNATA</span>
                  <span className="text-sm font-black text-amber-500">R$ 25,00</span>
                </div>
                <div className="flex justify-between items-center p-3 rounded-xl bg-white/5">
                  <span className="text-[10px] font-black text-white">02. BARÃO</span>
                  <span className="text-sm font-black text-slate-300">R$ 15,00</span>
                </div>
                <div className="flex justify-between items-center p-3 rounded-xl bg-white/5">
                  <span className="text-[10px] font-black text-white">03. ELITE</span>
                  <span className="text-sm font-black text-slate-400">R$ 10,00</span>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="bg-white/5 border border-white/10 rounded-[2.5rem] p-8">
           <h3 className="text-sm font-black uppercase tracking-widest text-white italic mb-6">Resgate PIX (Coins)</h3>
           <form onSubmit={handleWithdraw} className="space-y-4">
              <input type="number" value={withdrawAmount} onChange={(e) => setWithdrawAmount(e.target.value)} className="w-full h-12 bg-white/5 border border-white/10 rounded-xl px-4 text-white font-bold text-sm outline-none focus:border-amber-500/50" placeholder="Valor R$" />
              <input type="text" value={pixKey} onChange={(e) => setPixKey(e.target.value)} className="w-full h-12 bg-white/5 border border-white/10 rounded-xl px-4 text-white font-bold text-sm outline-none focus:border-amber-500/50" placeholder="Chave PIX" />
              {msg && (
                <div className={`p-4 rounded-xl text-[10px] font-bold leading-relaxed border animate-in slide-in-from-top-2 duration-300 ${
                  msg.type === 'success' ? 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20' : 'text-red-400 bg-red-500/10 border-red-500/20'
                }`}>
                  <div className="flex items-start gap-2">
                    {msg.type === 'error' && <Database size={14} className="mt-0.5 shrink-0" />}
                    <span>{msg.text}</span>
                  </div>
                </div>
              )}
              <button disabled={loading} className="w-full h-12 bg-amber-600 hover:bg-amber-500 text-white rounded-xl font-black uppercase text-[10px] tracking-widest transition-all flex items-center justify-center gap-2 shadow-lg shadow-amber-900/20 active:scale-95 disabled:opacity-50">
                {loading ? <Loader2 className="animate-spin" size={16} /> : <><Send size={14} /> Solicitar Saque</>}
              </button>
           </form>
        </div>
      </div>
      <div className="bg-white/5 border border-white/10 rounded-[2.5rem] p-8 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-5"><TrendingUp size={120} className="text-emerald-500" /></div>
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2 mb-1"><Calendar size={14} className="text-emerald-500" /><h3 className="text-sm font-black uppercase tracking-widest text-white italic">Fluxo de Saques Rus</h3></div>
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Performance real dos últimos 30 dias</p>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Acumulado</p>
            <p className="text-2xl font-black text-emerald-500 italic">{formatCurrency(performanceData.reduce((acc, curr) => acc + curr.amount, 0))}</p>
          </div>
        </div>
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={performanceData}>
              <defs><linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/><stop offset="95%" stopColor="#10b981" stopOpacity={0}/></linearGradient></defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#ffffff05" />
              <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 10, fontWeight: 700 }} dy={10} />
              <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 10, fontWeight: 700 }} tickFormatter={(val) => `R$${val}`} />
              <Tooltip contentStyle={{ backgroundColor: '#0a0a0b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }} itemStyle={{ color: '#10b981' }} formatter={(v: any) => [formatCurrency(v), "Total"]} />
              <Area type="monotone" dataKey="amount" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorAmount)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
