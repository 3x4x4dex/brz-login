
import React, { useState, useEffect } from 'react';
import { 
  Check, 
  X, 
  Copy, 
  Users, 
  Wallet, 
  User, 
  Coins, 
  Plus, 
  Minus,
  Search,
  Trophy,
  Send
} from 'lucide-react';
import { WithdrawRequest, SiteUser } from '../types';
import { supabase } from '../supabaseClient';

interface AdminPanelProps {
  requests: WithdrawRequest[];
  onUpdate: () => void;
}

export const AdminPanel: React.FC<AdminPanelProps> = ({ requests, onUpdate }) => {
  const [tab, setTab] = useState<'withdraws' | 'users' | 'members'>('withdraws');
  const [pendingUsers, setPendingUsers] = useState<SiteUser[]>([]);
  const [allUsers, setAllUsers] = useState<SiteUser[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [processingId, setProcessingId] = useState<number | string | null>(null);
  
  // Estado para controlar os valores dos inputs de coins por usuário
  const [coinInputs, setCoinInputs] = useState<Record<string, string>>({});

  const fetchData = async () => {
    const { data: pData } = await supabase.from('site_users').select('*').eq('status', 'pending');
    setPendingUsers(pData || []);
    const { data: uData } = await supabase.from('site_users').select('*').order('mta_login');
    setAllUsers(uData || []);
  };

  useEffect(() => { fetchData(); }, [tab]);

  const handleWithdraw = async (id: number, status: 'approved' | 'denied') => {
    setProcessingId(id);
    try {
      const { error } = await supabase.from('withdraw_requests').update({ status }).eq('id', id);
      if (error) throw error;
      onUpdate();
    } catch (err) { alert("Erro ao processar saque."); }
    finally { setProcessingId(null); }
  };

  const handleCoinUpdate = async (id: string, currentBalance: number, isAddition: boolean) => {
    const amountStr = coinInputs[id];
    const amount = parseFloat(amountStr);

    if (isNaN(amount) || amount <= 0) {
      alert("Por favor, insira um valor válido maior que zero.");
      return;
    }

    setProcessingId(id);
    const finalAmount = isAddition ? amount : -amount;
    
    try {
      const { error } = await supabase
        .from('site_users')
        .update({ coins: currentBalance + finalAmount })
        .eq('id', id);
      
      if (error) throw error;
      
      // Limpar o input após o sucesso
      setCoinInputs(prev => ({ ...prev, [id]: '' }));
      fetchData();
    } catch (err) { 
      alert("Erro ao atualizar saldo de coins."); 
    } finally { 
      setProcessingId(null); 
    }
  };

  const handleInputChange = (id: string, value: string) => {
    setCoinInputs(prev => ({ ...prev, [id]: value }));
  };

  const filteredUsers = allUsers.filter(u => 
    u.mta_login.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    // Poderia ser um toast, mas mantendo o padrão do arquivo
    alert("Chave PIX copiada!");
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-wrap gap-2 p-1.5 bg-white/5 rounded-2xl w-fit border border-white/5">
        <button onClick={() => setTab('withdraws')} className={`px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${tab === 'withdraws' ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/20' : 'text-slate-500'}`}>Saques</button>
        <button onClick={() => setTab('users')} className={`px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${tab === 'users' ? 'bg-amber-600 text-white shadow-lg shadow-amber-600/20' : 'text-slate-500'}`}>Gestão Coins</button>
        <button onClick={() => setTab('members')} className={`px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${tab === 'members' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'text-slate-500'}`}>Aprovação</button>
      </div>

      {tab === 'withdraws' && (
        <div className="bg-white/5 border border-white/10 rounded-[2rem] overflow-hidden shadow-2xl">
          <div className="px-8 py-6 border-b border-white/5 bg-white/[0.02]">
            <h3 className="text-lg font-black uppercase tracking-tighter text-white italic">Fila de Saques</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-white/[0.02] text-[10px] font-black uppercase text-slate-500 border-b border-white/5">
                <tr>
                  <th className="px-8 py-5">Jogador</th>
                  <th className="px-8 py-5">Tipo</th>
                  <th className="px-8 py-5">Chave PIX</th>
                  <th className="px-8 py-5">Valor</th>
                  <th className="px-8 py-5 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {requests.length === 0 ? (
                  <tr><td colSpan={5} className="px-8 py-20 text-center opacity-30 uppercase text-xs font-bold tracking-widest">Nenhum saque pendente</td></tr>
                ) : (
                  requests.map((req) => (
                    <tr key={req.id} className="hover:bg-white/[0.01] transition-colors group">
                      <td className="px-8 py-6 font-bold text-white">{req.mta_login}</td>
                      <td className="px-8 py-6 uppercase text-[9px] font-black">
                         <span className={req.currency_type === 'coin' ? 'text-amber-500' : 'text-emerald-500'}>{req.currency_type}</span>
                      </td>
                      <td className="px-8 py-6">
                        <div className="flex items-center gap-3">
                          <span className="text-sm text-slate-400 font-mono bg-white/5 px-3 py-1.5 rounded-lg border border-white/5">{req.pix_key}</span>
                          <button 
                            onClick={() => copyToClipboard(req.pix_key)}
                            className="p-2 rounded-lg bg-white/5 text-slate-400 hover:text-white hover:bg-white/10 border border-white/10 transition-all active:scale-90"
                            title="Copiar Chave PIX"
                          >
                            <Copy size={14} />
                          </button>
                        </div>
                      </td>
                      <td className="px-8 py-6 font-black text-white italic">R$ {req.amount.toLocaleString()}</td>
                      <td className="px-8 py-6 flex justify-end gap-2">
                        <button onClick={() => handleWithdraw(req.id, 'denied')} className="h-10 w-10 rounded-xl bg-red-500/10 text-red-500 flex items-center justify-center hover:bg-red-500 hover:text-white transition-all"><X size={18}/></button>
                        <button onClick={() => handleWithdraw(req.id, 'approved')} className="h-10 px-6 rounded-xl bg-emerald-600 text-white font-black uppercase text-[10px] shadow-lg shadow-emerald-600/20 hover:scale-105 transition-all">Pagar PIX</button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'users' && (
        <div className="bg-white/5 border border-white/10 rounded-[2rem] overflow-hidden shadow-2xl">
          <div className="p-8 border-b border-white/5 flex flex-col md:flex-row justify-between items-center gap-4">
            <h3 className="text-sm font-black uppercase text-white italic tracking-widest">Gestão de Créditos (Coins)</h3>
            <div className="relative w-full md:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={14}/>
              <input 
                value={searchTerm} 
                onChange={e => setSearchTerm(e.target.value)} 
                className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-2 text-xs text-white outline-none focus:border-amber-500/50 transition-all"
                placeholder="Buscar login..."
              />
            </div>
          </div>
          <table className="w-full text-left">
            <thead className="bg-white/[0.02] text-[10px] font-black uppercase text-slate-500 border-b border-white/5">
              <tr>
                <th className="px-8 py-5">Jogador</th>
                <th className="px-8 py-5">Saldo Atual</th>
                <th className="px-8 py-5 text-right">Alterar Quantidade</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filteredUsers.length === 0 ? (
                <tr><td colSpan={3} className="px-8 py-20 text-center opacity-30 uppercase text-xs font-bold tracking-widest">Nenhum usuário encontrado</td></tr>
              ) : (
                filteredUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-white/[0.01] transition-colors">
                    <td className="px-8 py-6">
                      <p className="font-bold text-white">{user.mta_login}</p>
                      <p className="text-[10px] text-slate-500">{user.email}</p>
                    </td>
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-2">
                        <Coins size={14} className="text-amber-500" />
                        <span className="font-black text-amber-500 italic">R$ {(user.coins || 0).toLocaleString()}</span>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <div className="flex justify-end items-center gap-2">
                        <div className="relative group">
                          <input 
                            type="number"
                            placeholder="Quantidade"
                            value={coinInputs[user.id] || ''}
                            onChange={(e) => handleInputChange(user.id, e.target.value)}
                            className="w-28 h-10 bg-white/5 border border-white/10 rounded-xl px-3 text-xs text-white outline-none focus:border-amber-500/50 transition-all font-bold"
                          />
                        </div>
                        <button 
                          disabled={processingId === user.id}
                          onClick={() => handleCoinUpdate(user.id, user.coins || 0, true)} 
                          className="h-10 px-3 rounded-xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 hover:bg-emerald-500 hover:text-white transition-all flex items-center gap-1 text-[10px] font-black uppercase"
                        >
                          <Plus size={14}/> Add
                        </button>
                        <button 
                          disabled={processingId === user.id}
                          onClick={() => handleCoinUpdate(user.id, user.coins || 0, false)} 
                          className="h-10 px-3 rounded-xl bg-red-500/10 text-red-500 border border-red-500/20 hover:bg-red-500 hover:text-white transition-all flex items-center gap-1 text-[10px] font-black uppercase"
                        >
                          <Minus size={14}/> Rem
                        </button>
                        <button 
                          disabled={processingId === user.id}
                          onClick={() => {
                            setCoinInputs(prev => ({ ...prev, [user.id]: '25' }));
                            setTimeout(() => handleCoinUpdate(user.id, user.coins || 0, true), 10);
                          }}
                          className="h-10 px-4 rounded-xl bg-amber-600 text-white text-[10px] font-black flex items-center gap-2 hover:scale-105 transition-all shadow-lg shadow-amber-600/20"
                        >
                          <Trophy size={14}/> Top 1
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'members' && (
        <div className="bg-white/5 border border-white/10 rounded-[2rem] overflow-hidden shadow-2xl">
          <div className="px-8 py-6 border-b border-white/5 bg-white/[0.02]">
            <h3 className="text-lg font-black uppercase tracking-tighter text-white italic">Aprovação de Novos Membros</h3>
          </div>
          <table className="w-full text-left">
            <thead className="bg-white/[0.02] text-[10px] font-black uppercase text-slate-500 border-b border-white/5">
              <tr>
                <th className="px-8 py-5">MTA Login</th>
                <th className="px-8 py-5">Serial</th>
                <th className="px-8 py-5">E-mail</th>
                <th className="px-8 py-5 text-right">Decisão</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {pendingUsers.length === 0 ? (
                <tr><td colSpan={4} className="px-8 py-20 text-center opacity-30 uppercase text-xs font-bold tracking-widest">Nenhuma conta pendente</td></tr>
              ) : (
                pendingUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-white/[0.01] transition-colors">
                    <td className="px-8 py-6 font-bold text-white">{user.mta_login}</td>
                    <td className="px-8 py-6">
                       <div className="flex items-center gap-2">
                         <span className="font-mono text-slate-500 text-xs truncate max-w-[150px]">{user.mta_serial}</span>
                         <button onClick={() => copyToClipboard(user.mta_serial)} className="text-slate-600 hover:text-white transition-colors"><Copy size={12}/></button>
                       </div>
                    </td>
                    <td className="px-8 py-6 text-slate-400 text-sm">{user.email}</td>
                    <td className="px-8 py-6 flex justify-end gap-2">
                      <button disabled={processingId === user.id} onClick={() => handleUserApproval(user.id, 'denied')} className="h-10 w-10 rounded-xl bg-red-500/10 text-red-500 flex items-center justify-center hover:bg-red-500 hover:text-white transition-all"><X size={18}/></button>
                      <button disabled={processingId === user.id} onClick={() => handleUserApproval(user.id, 'approved')} className="h-10 px-6 rounded-xl bg-emerald-600 text-white font-black uppercase tracking-widest text-[10px] hover:scale-105 transition-all">Aceitar</button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
  
  async function handleUserApproval(id: string, status: 'approved' | 'denied') {
    setProcessingId(id);
    try {
      const { error } = await supabase.from('site_users').update({ status }).eq('id', id);
      if (error) throw error;
      fetchData();
    } catch (err) { alert("Erro ao processar usuário."); }
    finally { setProcessingId(null); }
  }
};
