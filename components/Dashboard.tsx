
import React, { useMemo, useState, useEffect } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts';
import { Transaction, KPI } from '../types';
import { Shield, TrendingUp, Activity, MapPin, Scan, Radar, Sparkles, Printer, FileText, PieChart as PieIcon, DollarSign, Building2, Briefcase } from 'lucide-react';
import { getHotspotAnalysis, getPredictiveForecast } from '../services/geminiService';

interface Props {
  transactions: Transaction[];
  kpi: KPI;
  period: string;
  aiReport: string | null;
  currencySymbol: string;
}

// Colors: Blue for Capital, Orange for Operational
const COLORS = ['#3b82f6', '#f97316', '#10b981', '#ef4444', '#8b5cf6', '#ec4899', '#6366f1'];

const Dashboard: React.FC<Props> = ({ transactions, kpi, period, aiReport, currencySymbol }) => {
  const [aggregation, setAggregation] = useState<'month' | 'quarter'>('month');
  const [hotspotBrief, setHotspotBrief] = useState<string>("Analyzing cost centers...");
  const [prediction, setPrediction] = useState<{riskLevel?: string, predictedHotspot?: string, forecastText?: string, recommendedAction?: string} | null>(null);

  useEffect(() => {
    let isMounted = true;
    const fetchData = async () => {
        if (transactions.length > 0) {
            const analysis = await getHotspotAnalysis(transactions);
            if (isMounted) setHotspotBrief(analysis);

            const predJson = await getPredictiveForecast(transactions);
            try {
                const predData = JSON.parse(predJson);
                if (isMounted) setPrediction(predData);
            } catch (e) {
                console.error("Failed to parse prediction", e);
            }
        }
    };
    fetchData();
    return () => { isMounted = false; };
  }, [transactions]);

  const parsedReport = useMemo(() => {
      if (!aiReport) return null;
      try {
          return JSON.parse(aiReport);
      } catch (e) {
          console.error("Failed to parse report JSON", e);
          return null;
      }
  }, [aiReport]);

  const handlePrint = () => {
      window.print();
  };

  // Chart Data: Capital vs Operational
  const chartData = useMemo(() => {
    const data: Record<string, { name: string; capital: number; operational: number; label: string }> = {};
    
    transactions.forEach(t => {
      const date = new Date(t.date);
      let key = '';
      let label = '';

      if (aggregation === 'quarter') {
        const q = Math.floor(date.getMonth() / 3) + 1;
        key = `${date.getFullYear()}-Q${q}`;
        label = `Q${q} ${date.getFullYear()}`;
      } else {
        key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        label = date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
      }
      
      if (!data[key]) {
        data[key] = { name: key, label, capital: 0, operational: 0 };
      }
      if (t.type === 'Capital') data[key].capital += t.value;
      else data[key].operational += t.value;
    });

    return Object.values(data).sort((a, b) => a.name.localeCompare(b.name));
  }, [transactions, aggregation]);

  const categoryData = useMemo(() => {
    const data: Record<string, number> = {};
    transactions.filter(t => t.type === 'Operational').forEach(t => {
      data[t.category] = (data[t.category] || 0) + t.value;
    });
    return Object.entries(data)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [transactions]);

  // Heatmap Data (Simulated based on Departments)
  const heatmapData = useMemo(() => {
      const depts = Array(9).fill(0).map((_, i) => ({ id: i + 1, value: 0, label: `Dept ${i+1}` }));
      transactions.forEach(t => {
          // Rudimentary hashing to map department strings to 9 buckets
          let hash = 0;
          if (t.suburb) {
            for (let i = 0; i < t.suburb.length; i++) hash += t.suburb.charCodeAt(i);
          }
          const idx = hash % 9;
          depts[idx].value += t.value;
      });
      const max = Math.max(...depts.map(s => s.value)) || 1;
      return depts.map(s => ({
          ...s,
          intensity: s.value / max 
      }));
  }, [transactions]);

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const dataPoint = payload[0].payload;
      return (
        <div className="bg-bi-800 border border-bi-700 p-3 rounded shadow-xl">
          <p className="text-gray-200 font-bold mb-1">{dataPoint.label || dataPoint.name || label}</p>
          {payload.map((entry: any, index: number) => (
            <p key={index} style={{ color: entry.color }}>
              {entry.name}: {currencySymbol} {entry.value.toLocaleString()}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6 animate-fade-in print:space-y-4">
      {/* Header with Print */}
      <div className="flex justify-between items-center print:hidden">
          <h2 className="text-lg font-bold text-gray-300">Financial Intelligence Overview</h2>
          <button 
            onClick={handlePrint}
            className="flex items-center gap-2 px-3 py-1.5 bg-bi-800 text-gray-300 rounded hover:bg-bi-700 transition-colors text-sm"
          >
              <Printer size={16} /> Print Report
          </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 print:grid-cols-4 print:gap-2">
        <div className="bg-bi-800 border-l-4 border-blue-500 p-4 rounded-lg shadow-lg flex items-center justify-between print:border print:border-gray-300 print:bg-white print:text-black">
          <div>
            <p className="text-gray-400 text-sm print:text-gray-600">Total Capex</p>
            <div className="flex items-baseline">
              <p className="text-2xl font-bold text-white print:text-black">{currencySymbol} {kpi.totalCapitalSpend.toLocaleString()}</p>
            </div>
          </div>
          <div className="bg-bi-900 p-3 rounded-full text-blue-500 print:bg-gray-100">
            <Briefcase size={24} />
          </div>
        </div>

        <div className="bg-bi-800 border-l-4 border-orange-500 p-4 rounded-lg shadow-lg flex items-center justify-between print:border print:border-gray-300 print:bg-white print:text-black">
          <div>
            <p className="text-gray-400 text-sm print:text-gray-600">Total Opex</p>
             <div className="flex items-baseline">
                <p className="text-2xl font-bold text-white print:text-black">{currencySymbol} {kpi.totalOperationalSpend.toLocaleString()}</p>
             </div>
          </div>
          <div className="bg-bi-900 p-3 rounded-full text-orange-500 print:bg-gray-100">
            <Activity size={24} />
          </div>
        </div>

        <div className="bg-bi-800 border-l-4 border-emerald-500 p-4 rounded-lg shadow-lg flex items-center justify-between print:border print:border-gray-300 print:bg-white print:text-black">
          <div>
            <p className="text-gray-400 text-sm print:text-gray-600">Total Spend</p>
             <div className="flex items-baseline">
                <p className="text-2xl font-bold text-white print:text-black">{currencySymbol} {kpi.totalSpend.toLocaleString()}</p>
             </div>
          </div>
          <div className="bg-bi-900 p-3 rounded-full text-emerald-500 print:bg-gray-100">
            <DollarSign size={24} />
          </div>
        </div>

        <div className="bg-bi-800 border-l-4 border-purple-500 p-4 rounded-lg shadow-lg flex items-center justify-between print:border print:border-gray-300 print:bg-white print:text-black">
          <div>
            <p className="text-gray-400 text-sm print:text-gray-600">Efficiency Score</p>
            <p className="text-2xl font-bold text-white print:text-black">{kpi.efficiencyScore.toFixed(0)}</p>
          </div>
          <div className="bg-bi-900 p-3 rounded-full text-purple-500 print:bg-gray-100">
            <TrendingUp size={24} />
          </div>
        </div>
      </div>

      {/* AI Financial Report Section */}
      {parsedReport && (
       <div className="bg-bi-800 rounded-xl border border-bi-700 shadow-xl overflow-hidden animate-fade-in print:bg-white print:border-gray-300 print:text-black">
          <div className="p-4 border-b border-bi-700 bg-gradient-to-r from-bi-900 to-bi-800 flex items-center gap-2 print:bg-white print:border-gray-200">
             <Briefcase className="text-cyan-400 print:text-cyan-700" /> 
             <h3 className="text-lg font-bold text-white print:text-black">Financial Intelligence Budget Report</h3>
             <span className="text-xs bg-cyan-900/50 text-cyan-300 px-2 py-0.5 rounded border border-cyan-500/30 print:hidden">CFO EYES ONLY</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6 p-6">
             <div className="space-y-2">
                <h4 className="text-sm font-bold text-gray-400 uppercase flex items-center gap-2 print:text-gray-600"><FileText size={14}/> Executive Summary</h4>
                <p className="text-sm text-gray-300 leading-relaxed print:text-gray-800">{parsedReport.commandSummary}</p>
             </div>
             <div className="space-y-2">
                <h4 className="text-sm font-bold text-gray-400 uppercase flex items-center gap-2 print:text-gray-600"><Building2 size={14}/> Cost Center Analysis</h4>
                <p className="text-sm text-gray-300 leading-relaxed print:text-gray-800">{parsedReport.hotspotAnalysis}</p>
             </div>
             <div className="space-y-2">
                <h4 className="text-sm font-bold text-gray-400 uppercase flex items-center gap-2 print:text-gray-600"><PieIcon size={14}/> Category Breakdown</h4>
                <p className="text-sm text-gray-300 leading-relaxed print:text-gray-800">{parsedReport.sectorBreakdown}</p>
             </div>
             <div className="space-y-2">
                <h4 className="text-sm font-bold text-gray-400 uppercase flex items-center gap-2 print:text-gray-600"><Shield size={14}/> Strategic Recommendations</h4>
                <p className="text-sm text-gray-300 leading-relaxed print:text-gray-800">{parsedReport.tacticalRecommendations}</p>
             </div>
          </div>
       </div>
      )}

      {/* Predictive & Map Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 print:grid-cols-2">
        
        {/* Predictive AI Section */}
        <div className="lg:col-span-1 bg-gradient-to-br from-bi-800 to-bi-900 p-6 rounded-xl border border-bi-700 shadow-xl flex flex-col relative overflow-hidden print:bg-white print:text-black print:border-gray-300">
            <div className="absolute top-0 right-0 p-4 opacity-10 print:hidden">
                <Sparkles size={120} />
            </div>
            <div className="flex items-center justify-between mb-6 z-10">
                <h3 className="text-lg font-semibold text-white flex items-center gap-2 print:text-black">
                    <Radar size={18} className="text-purple-400 animate-pulse print:text-purple-800"/> Cash Flow Forecast
                </h3>
                <span className="text-[10px] bg-purple-900/50 text-purple-300 px-2 py-1 rounded border border-purple-500/30 print:bg-purple-100 print:text-purple-800 print:border-purple-300">AI PREDICTION</span>
            </div>

            {prediction ? (
                <div className="space-y-4 z-10">
                    <div className="flex items-center justify-between">
                        <span className="text-gray-400 text-sm print:text-gray-600">Risk Level</span>
                        <span className={`text-lg font-bold px-3 py-1 rounded ${
                            prediction.riskLevel === 'Critical' ? 'bg-red-900 text-red-200 print:bg-red-100 print:text-red-800' :
                            prediction.riskLevel === 'High' ? 'bg-orange-900 text-orange-200 print:bg-orange-100 print:text-orange-800' :
                            prediction.riskLevel === 'Medium' ? 'bg-yellow-900 text-yellow-200 print:bg-yellow-100 print:text-yellow-800' :
                            'bg-green-900 text-green-200 print:bg-green-100 print:text-green-800'
                        }`}>{prediction.riskLevel}</span>
                    </div>
                    <div>
                        <span className="text-gray-400 text-sm block mb-1 print:text-gray-600">Projected High Spend Dept</span>
                        <div className="text-white font-mono text-lg print:text-black">{prediction.predictedHotspot || "Calculating..."}</div>
                    </div>
                    <div className="bg-bi-900/50 p-3 rounded border border-bi-700 print:bg-gray-50 print:border-gray-200">
                        <p className="text-xs text-purple-200 italic print:text-purple-900">"{prediction.forecastText}"</p>
                    </div>
                    <div className="flex items-start gap-2">
                        <Shield size={16} className="text-emerald-400 mt-1 shrink-0 print:text-emerald-700"/>
                        <p className="text-xs text-gray-300 print:text-gray-700">{prediction.recommendedAction}</p>
                    </div>
                </div>
            ) : (
                <div className="flex-1 flex items-center justify-center text-gray-500 text-sm z-10">
                    Generating financial model...
                </div>
            )}
        </div>

        {/* Department Heatmap */}
        <div className="lg:col-span-2 bg-bi-800 p-6 rounded-xl border border-bi-700 shadow-xl flex flex-col print:bg-white print:border-gray-300 print:text-black">
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-white flex items-center gap-2 print:text-black"><Scan size={18} className="text-orange-500"/> Department Cost Map</h3>
            </div>
            
            <div className="flex gap-6 h-full">
                {/* The Map Grid */}
                <div className="w-1/2 grid grid-cols-3 gap-2">
                    {heatmapData.map((dept) => {
                        const isHot = dept.intensity > 0.6;
                        const opacity = Math.max(0.1, dept.intensity);
                        return (
                            <div 
                                key={dept.id} 
                                className={`rounded-md flex flex-col items-center justify-center p-2 transition-all border border-transparent hover:border-white/50 relative overflow-hidden group aspect-square`}
                                style={{ 
                                    backgroundColor: isHot ? `rgba(239, 68, 68, ${opacity})` : `rgba(59, 130, 246, ${opacity})`,
                                    borderColor: 'rgba(128,128,128,0.2)'
                                }}
                            >
                                <span className="text-xs font-bold text-white relative z-10 print:text-black">D-{dept.id}</span>
                                <span className="text-[10px] text-white/80 relative z-10 print:text-black/80">{currencySymbol}{dept.value > 1000 ? (dept.value/1000).toFixed(0)+'k' : dept.value}</span>
                                {isHot && <div className="absolute inset-0 bg-red-500/20 animate-pulse z-0 print:hidden"></div>}
                            </div>
                        );
                    })}
                </div>

                {/* AI Insight Box */}
                <div className="w-1/2 flex flex-col gap-4">
                    <div className="bg-bi-900/80 p-4 rounded-lg border border-bi-700 flex-1 print:bg-gray-50 print:border-gray-200">
                        <p className="text-[10px] text-cyan-400 font-bold mb-2 uppercase flex items-center gap-2 print:text-cyan-800">
                            <Activity size={12}/> Controller Insight
                        </p>
                        <p className="text-sm text-gray-300 leading-relaxed italic print:text-gray-800">
                            "{hotspotBrief}"
                        </p>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs text-gray-400 print:text-gray-600">
                        <div className="flex items-center gap-2"><div className="w-3 h-3 bg-red-500 rounded-sm"></div> High Variance</div>
                        <div className="flex items-center gap-2"><div className="w-3 h-3 bg-blue-500/30 rounded-sm"></div> Low Variance</div>
                    </div>
                </div>
            </div>
        </div>
      </div>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 print:grid-cols-2 print:break-inside-avoid">
        
        {/* Spend Trends */}
        <div className="lg:col-span-2 bg-bi-800 p-6 rounded-xl border border-bi-700 shadow-xl relative print:bg-white print:border-gray-300">
          <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-white flex items-center gap-2 print:text-black"><TrendingUp size={18} className="text-bi-accent"/> Spending Trends ({currencySymbol})</h3>
              
              {(period === 'year' || period === 'all') && (
                  <div className="flex bg-bi-900 rounded p-0.5 print:hidden">
                      <button 
                        onClick={() => setAggregation('month')}
                        className={`px-3 py-1 text-xs font-medium rounded transition-colors ${aggregation === 'month' ? 'bg-bi-700 text-white' : 'text-gray-400 hover:text-white'}`}
                      >
                          Monthly
                      </button>
                      <button 
                        onClick={() => setAggregation('quarter')}
                        className={`px-3 py-1 text-xs font-medium rounded transition-colors ${aggregation === 'quarter' ? 'bg-bi-700 text-white' : 'text-gray-400 hover:text-white'}`}
                      >
                          Quarterly
                      </button>
                  </div>
              )}
          </div>
          
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                <XAxis dataKey="label" stroke="#94a3b8" tick={{fontSize: 12}} />
                <YAxis stroke="#94a3b8" tick={{fontSize: 12}} />
                <RechartsTooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ paddingTop: '20px' }} />
                <Bar dataKey="capital" name="Capital Exp" fill="#3b82f6" radius={[4, 4, 0, 0]} barSize={aggregation === 'quarter' ? 40 : 20} />
                <Bar dataKey="operational" name="Operational Exp" fill="#f97316" radius={[4, 4, 0, 0]} barSize={aggregation === 'quarter' ? 40 : 20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Opex Distribution */}
        <div className="lg:col-span-1 bg-bi-800 p-6 rounded-xl border border-bi-700 shadow-xl print:bg-white print:border-gray-300">
          <h3 className="text-lg font-semibold text-white mb-4 print:text-black">Opex Distribution</h3>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={2}
                  dataKey="value"
                >
                  {categoryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} stroke="none" />
                  ))}
                </Pie>
                <RechartsTooltip content={<CustomTooltip />} />
                <Legend 
                  layout="horizontal" 
                  verticalAlign="bottom" 
                  align="center"
                  wrapperStyle={{ fontSize: '10px', paddingTop: '10px' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>
    </div>
  );
};

export default Dashboard;
