
import React, { useState, useEffect } from 'react';
import { Transaction, TransactionType, CAPITAL_CATEGORIES, OPERATIONAL_CATEGORIES, BranchProfile } from '../types';
import { loadBranchProfile } from '../services/storageService';
import { getPredictiveForecast } from '../services/geminiService';
import { DollarSign, MapPin, Save, Calendar, Clock, Globe, Building2, TrendingUp, Radar, Activity, Briefcase } from 'lucide-react';

interface Props {
  onAdd: (transaction: Transaction) => void;
  transactions: Transaction[]; 
}

const DailyCapture: React.FC<Props> = ({ onAdd, transactions }) => {
  const [type, setType] = useState<TransactionType>('Operational');
  const [value, setValue] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [time, setTime] = useState(new Date().toTimeString().slice(0, 5));
  const [category, setCategory] = useState(OPERATIONAL_CATEGORIES[0]);
  
  // Org State
  const [profile, setProfile] = useState<BranchProfile | null>(null);
  const [useDatabase, setUseDatabase] = useState(true);
  
  const [dbDept, setDbDept] = useState('');
  const [dbCostCenter, setDbCostCenter] = useState('');

  // Manual Inputs
  const [manDept, setManDept] = useState('');
  const [manCostCenter, setManCostCenter] = useState('');
  const [manBranch, setManBranch] = useState('');
  const [manProvince, setManProvince] = useState('');
  const [manCountry, setManCountry] = useState('');

  // AI Forecast State
  const [forecast, setForecast] = useState<{riskLevel?: string, predictedHotspot?: string, recommendedAction?: string} | null>(null);

  useEffect(() => {
    const p = loadBranchProfile();
    setProfile(p);
    if (p.departments.length > 0) setDbDept(p.departments[0]);
    if (p.costCenters.length > 0) setDbCostCenter(p.costCenters[0]);
    
    setManBranch(p.town);
    setManProvince(p.province);
    setManCountry(p.country);
  }, []);

  useEffect(() => {
     setCategory(type === 'Capital' ? CAPITAL_CATEGORIES[0] : OPERATIONAL_CATEGORIES[0]);
  }, [type]);

  // Load Forecast
  useEffect(() => {
    const loadForecast = async () => {
        if (transactions.length > 0) {
            const json = await getPredictiveForecast(transactions);
            try {
                setForecast(JSON.parse(json));
            } catch (e) {
                console.error("Failed to parse forecast in DailyCapture", e);
            }
        }
    };
    loadForecast();
  }, [transactions]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!value || !date || !category) return;

    let finalDept = '';
    let finalCC = '';
    let finalBranch = '';
    let finalProvince = '';
    let finalCountry = '';

    if (useDatabase && profile) {
        finalDept = dbDept;
        finalCC = dbCostCenter;
        finalBranch = profile.town;
        finalProvince = profile.province;
        finalCountry = profile.country;
    } else {
        finalDept = manDept;
        finalCC = manCostCenter;
        finalBranch = manBranch;
        finalProvince = manProvince;
        finalCountry = manCountry;
    }

    const locationStr = `${finalDept} - ${finalCC}`;

    const newTrans: Transaction = {
      id: crypto.randomUUID(),
      date,
      time,
      value: parseFloat(value),
      type,
      category,
      location: locationStr,
      suburb: finalDept,
      block: finalCC,
      town: finalBranch,
      province: finalProvince,
      country: finalCountry
    };

    onAdd(newTrans);
    setValue('');
  };

  const todaysTransactions = transactions.filter(i => i.date === date);

  return (
    <div className="max-w-7xl mx-auto h-full flex flex-col lg:flex-row gap-6 animate-fade-in pb-8">
        
        {/* Left Column: Capture Form */}
        <div className="flex-1 bg-bi-800 rounded-xl border border-bi-700 shadow-xl overflow-hidden flex flex-col">
            <div className="p-6 border-b border-bi-700 bg-gradient-to-r from-bi-800 to-bi-900">
                <h2 className="text-2xl font-bold text-white flex items-center gap-3">
                    <DollarSign className="text-bi-accent" /> Daily Expense Capture
                </h2>
                <p className="text-gray-400 text-sm mt-1">Manual logging of organizational expenditure.</p>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
                <form onSubmit={handleSubmit} className="space-y-6 max-w-3xl">
                    
                    {/* 1. Time & Type */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                         <div className="bg-bi-900/50 p-4 rounded-lg border border-bi-700/50 space-y-4">
                            <label className="text-xs font-bold text-gray-500 uppercase flex items-center gap-2">
                                <Clock size={14}/> Temporal Data
                            </label>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs text-gray-400 mb-1">Date</label>
                                    <input type="date" required value={date} onChange={e => setDate(e.target.value)} className="w-full bg-bi-800 border border-bi-700 rounded p-2 text-white focus:border-bi-accent focus:outline-none"/>
                                </div>
                                <div>
                                    <label className="block text-xs text-gray-400 mb-1">Time</label>
                                    <input type="time" required value={time} onChange={e => setTime(e.target.value)} className="w-full bg-bi-800 border border-bi-700 rounded p-2 text-white focus:border-bi-accent focus:outline-none"/>
                                </div>
                            </div>
                         </div>

                         <div className="bg-bi-900/50 p-4 rounded-lg border border-bi-700/50 space-y-4">
                             <label className="text-xs font-bold text-gray-500 uppercase flex items-center gap-2">
                                <DollarSign size={14}/> Classification
                            </label>
                            <div className="flex bg-bi-800 rounded p-1 border border-bi-700">
                                <button type="button" onClick={() => setType('Operational')} className={`flex-1 py-1.5 text-sm font-medium rounded transition-colors ${type === 'Operational' ? 'bg-orange-600 text-white' : 'text-gray-400'}`}>Opex</button>
                                <button type="button" onClick={() => setType('Capital')} className={`flex-1 py-1.5 text-sm font-medium rounded transition-colors ${type === 'Capital' ? 'bg-blue-600 text-white' : 'text-gray-400'}`}>Capex</button>
                            </div>
                            <select value={category} onChange={e => setCategory(e.target.value)} className="w-full bg-bi-800 border border-bi-700 rounded p-2 text-white focus:border-bi-accent focus:outline-none">
                                {(type === 'Capital' ? CAPITAL_CATEGORIES : OPERATIONAL_CATEGORIES).map(c => <option key={c} value={c}>{c}</option>)}
                            </select>
                         </div>
                    </div>

                    {/* 2. Amount */}
                    <div className="bg-bi-900/50 p-4 rounded-lg border border-bi-700/50">
                        <label className="text-xs font-bold text-gray-500 uppercase flex items-center gap-2 mb-2">
                            <TrendingUp size={14}/> Value
                        </label>
                        <div className="flex items-center gap-4">
                             <div className="flex-1">
                                <label className="block text-xs text-gray-400 mb-1">Total Amount (R)</label>
                                <input type="number" step="0.01" required value={value} onChange={e => setValue(e.target.value)} placeholder="0.00" className="w-full bg-bi-800 border border-bi-700 rounded p-2 text-white font-mono focus:border-bi-accent focus:outline-none"/>
                             </div>
                        </div>
                    </div>

                    {/* 3. Geographical Location */}
                    <div className="bg-bi-900/50 p-4 rounded-lg border border-bi-700/50">
                        <div className="flex justify-between items-center mb-4">
                            <label className="text-xs font-bold text-gray-500 uppercase flex items-center gap-2">
                                <Building2 size={14}/> Allocation
                            </label>
                            <div className="flex bg-bi-800 rounded p-0.5 border border-bi-700">
                                <button type="button" onClick={() => setUseDatabase(true)} className={`px-3 py-1 text-xs font-medium rounded ${useDatabase ? 'bg-bi-700 text-white' : 'text-gray-400'}`}>Database</button>
                                <button type="button" onClick={() => setUseDatabase(false)} className={`px-3 py-1 text-xs font-medium rounded ${!useDatabase ? 'bg-bi-700 text-white' : 'text-gray-400'}`}>Manual</button>
                            </div>
                        </div>

                        {useDatabase && profile ? (
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs text-gray-400 mb-1">Department</label>
                                    <select value={dbDept} onChange={e => setDbDept(e.target.value)} className="w-full bg-bi-800 border border-bi-700 rounded p-2 text-white text-sm focus:border-bi-accent focus:outline-none">
                                        {profile.departments.map(s => <option key={s} value={s}>{s}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs text-gray-400 mb-1">Cost Center</label>
                                    <select value={dbCostCenter} onChange={e => setDbCostCenter(e.target.value)} className="w-full bg-bi-800 border border-bi-700 rounded p-2 text-white text-sm focus:border-bi-accent focus:outline-none">
                                        {profile.costCenters.map(b => <option key={b} value={b}>{b}</option>)}
                                    </select>
                                </div>
                                <div className="col-span-2 text-xs text-gray-500 flex gap-4 mt-2 bg-bi-800 p-2 rounded">
                                    <span className="flex items-center gap-1"><Building2 size={10}/> {profile.town}</span>
                                    <span className="flex items-center gap-1"><MapPin size={10}/> {profile.province}</span>
                                    <span className="flex items-center gap-1"><Globe size={10}/> {profile.country}</span>
                                </div>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs text-gray-400 mb-1">Cost Center (GL)</label>
                                    <input type="text" value={manCostCenter} onChange={e => setManCostCenter(e.target.value)} placeholder="GL-XXXX" className="w-full bg-bi-800 border border-bi-700 rounded p-2 text-white text-sm focus:border-bi-accent focus:outline-none"/>
                                </div>
                                <div>
                                    <label className="block text-xs text-gray-400 mb-1">Department</label>
                                    <input type="text" value={manDept} onChange={e => setManDept(e.target.value)} placeholder="Department Name" className="w-full bg-bi-800 border border-bi-700 rounded p-2 text-white text-sm focus:border-bi-accent focus:outline-none"/>
                                </div>
                                <div>
                                    <label className="block text-xs text-gray-400 mb-1">Branch/City</label>
                                    <input type="text" value={manBranch} onChange={e => setManBranch(e.target.value)} className="w-full bg-bi-800 border border-bi-700 rounded p-2 text-white text-sm focus:border-bi-accent focus:outline-none"/>
                                </div>
                                <div>
                                    <label className="block text-xs text-gray-400 mb-1">Province</label>
                                    <input type="text" value={manProvince} onChange={e => setManProvince(e.target.value)} className="w-full bg-bi-800 border border-bi-700 rounded p-2 text-white text-sm focus:border-bi-accent focus:outline-none"/>
                                </div>
                                <div className="md:col-span-2">
                                    <label className="block text-xs text-gray-400 mb-1">Country</label>
                                    <input type="text" value={manCountry} onChange={e => setManCountry(e.target.value)} className="w-full bg-bi-800 border border-bi-700 rounded p-2 text-white text-sm focus:border-bi-accent focus:outline-none"/>
                                </div>
                            </div>
                        )}
                    </div>

                    <button type="submit" className="w-full bg-bi-accent hover:bg-blue-600 text-white font-bold py-3 rounded-lg shadow-lg shadow-blue-900/20 transition-all flex items-center justify-center gap-2">
                        <Save size={18} /> Save Transaction
                    </button>

                </form>
            </div>
        </div>

        {/* Right Column: AI Forecast & Today's Log */}
        <div className="w-full lg:w-96 flex flex-col gap-6">
            
            {/* AI Tactical Forecast Card */}
            <div className="bg-gradient-to-br from-bi-900 to-bi-800 rounded-xl border border-bi-700 shadow-xl p-4 relative overflow-hidden group">
                 <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity"><Radar size={80}/></div>
                 <h3 className="text-xs font-bold text-gray-400 uppercase mb-3 flex items-center gap-2 relative z-10">
                    <Radar size={14} className="text-purple-400 animate-pulse"/> Cash Flow Forecast
                 </h3>
                 {forecast ? (
                    <div className="space-y-3 relative z-10">
                        <div className="flex justify-between items-center bg-bi-900/50 p-2 rounded border border-bi-700/50">
                            <span className="text-white font-mono font-bold text-sm">{forecast.predictedHotspot || "Analyzing..."}</span>
                            <span className={`text-[10px] px-2 py-0.5 rounded uppercase font-bold tracking-wider ${
                                forecast.riskLevel === 'Critical' ? 'bg-red-500/80 text-white shadow-lg shadow-red-500/20' : 
                                forecast.riskLevel === 'High' ? 'bg-orange-500/80 text-white shadow-lg shadow-orange-500/20' : 
                                'bg-green-500/80 text-white shadow-lg shadow-green-500/20'
                            }`}>{forecast.riskLevel || "Stable"}</span>
                        </div>
                        <div className="flex gap-2 items-start">
                             <Activity size={14} className="text-bi-accent shrink-0 mt-0.5"/>
                             <p className="text-xs text-gray-300 leading-snug">{forecast.recommendedAction || "Monitor liquidity."}</p>
                        </div>
                    </div>
                 ) : (
                    <div className="text-xs text-gray-500 flex items-center gap-2 py-4">
                        <div className="w-2 h-2 bg-bi-accent rounded-full animate-bounce"></div> Building financial model...
                    </div>
                 )}
            </div>

            {/* Today's Log */}
            <div className="bg-bi-800 rounded-xl border border-bi-700 shadow-xl overflow-hidden flex flex-col flex-1">
                <div className="p-4 border-b border-bi-700 bg-bi-900/50">
                    <h3 className="font-bold text-white flex items-center gap-2">
                        <Calendar size={16} className="text-bi-accent"/> Today's Expenses
                    </h3>
                    <p className="text-xs text-gray-500">{date}</p>
                </div>
                <div className="flex-1 overflow-y-auto custom-scrollbar p-2 space-y-2">
                    {todaysTransactions.length === 0 && (
                        <div className="text-center text-gray-500 py-10 italic text-sm">No expenses logged for {date}</div>
                    )}
                    {todaysTransactions.map((inc, idx) => (
                        <div key={inc.id} className="bg-bi-900 border border-bi-700 rounded p-3 text-sm animate-fade-in hover:border-bi-accent transition-colors">
                            <div className="flex justify-between items-start mb-1">
                                <span className="font-bold text-white">{inc.time}</span>
                                <span className={`px-1.5 py-0.5 rounded text-[10px] uppercase font-bold ${inc.type === 'Operational' ? 'bg-orange-900/50 text-orange-300' : 'bg-blue-900/50 text-blue-300'}`}>{inc.type === 'Operational' ? 'Opex' : 'Capex'}</span>
                            </div>
                            <div className="text-gray-300 font-medium">{inc.category}</div>
                            <div className="text-gray-500 text-xs mt-1 flex items-center gap-1">
                                <Building2 size={10}/> {inc.location}
                            </div>
                            <div className="text-white font-mono text-xs mt-1 text-right font-bold">R {inc.value.toFixed(2)}</div>
                        </div>
                    ))}
                </div>
            </div>
        </div>

    </div>
  );
};

export default DailyCapture;
