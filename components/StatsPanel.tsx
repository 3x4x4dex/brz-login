
import React from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from 'recharts';
import { ClientData } from '../types';

interface StatsPanelProps {
  data: ClientData[];
}

export const StatsPanel: React.FC<StatsPanelProps> = ({ data }) => {
  const chartData = data.slice(0, 10).map(c => ({
    name: (c.fullname || c.name || c.firstname || 'User').split(' ')[0],
    wealth: c.total_wealth
  }));

  const totalPool = data.reduce((acc, curr) => acc + curr.total_wealth, 0);
  const pieData = [
    { name: 'Top 1', value: data[0]?.total_wealth || 0 },
    { name: 'Top 2-5', value: data.slice(1, 5).reduce((a, b) => a + b.total_wealth, 0) },
    { name: 'Restantes', value: data.slice(5).reduce((a, b) => a + b.total_wealth, 0) }
  ];

  const COLORS = ['#fbbf24', '#34d399', '#60a5fa'];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-12">
      <div className="bg-white/5 border border-white/10 rounded-3xl p-6">
        <h3 className="text-lg font-bold mb-6 text-white flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
          Top 10 Wealth Distribution
        </h3>
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <XAxis dataKey="name" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis hide />
              <Tooltip 
                contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px', color: '#fff' }}
                itemStyle={{ color: '#10b981' }}
              />
              <Bar dataKey="wealth" radius={[6, 6, 0, 0]}>
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={index === 0 ? '#fbbf24' : '#10b981'} fillOpacity={0.8} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white/5 border border-white/10 rounded-3xl p-6">
        <h3 className="text-lg font-bold mb-6 text-white flex items-center gap-2">
          Concentração de Riqueza
        </h3>
        <div className="flex flex-col md:flex-row items-center gap-8">
          <div className="h-[250px] w-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex-1 space-y-4">
             {pieData.map((item, idx) => (
               <div key={item.name} className="flex items-center justify-between">
                 <div className="flex items-center gap-2 text-sm text-slate-400">
                   <div className="h-3 w-3 rounded-full" style={{ backgroundColor: COLORS[idx] }}></div>
                   {item.name}
                 </div>
                 <div className="text-sm font-bold text-white">
                   {((item.value / totalPool) * 100).toFixed(1)}%
                 </div>
               </div>
             ))}
             <div className="pt-4 border-t border-white/5">
                <p className="text-xs text-slate-500 uppercase font-bold tracking-widest mb-1">Fortuna Total do Grupo</p>
                <p className="text-2xl font-black text-white">
                  {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', notation: 'compact' }).format(totalPool)}
                </p>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};
