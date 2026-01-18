
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Transaction, TimePeriod, KPI, OPERATIONAL_CATEGORIES } from './types';
import { saveTransactions, loadTransactions, generateSampleData, exportToCSV, importFromCSV, exportToMatrixExcel, exportToDailyLogExcel, saveCustomCategories, loadCustomCategories } from './services/storageService';
import { analyzeFinances } from './services/geminiService';
import { generatePowerPoint } from './services/pptService';
import Dashboard from './components/Dashboard';
import TransactionForm from './components/TransactionForm';
import BudgetMatrix from './components/BudgetMatrix';
import Settings from './components/Settings';
import CentralDatabase from './components/CentralDatabase';
import DailyCapture from './components/DailyCapture';
import { 
  LayoutDashboard, 
  List, 
  Settings as SettingsIcon, 
  Plus, 
  Download,
  Upload, 
  Bot, 
  Grid3X3,
  Table2,
  Presentation,
  ShieldAlert,
  Siren,
  Trash2,
  FileSpreadsheet,
  Database,
  PenTool,
  Wallet,
  DollarSign
} from 'lucide-react';

const App: React.FC = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [view, setView] = useState<'dashboard' | 'transactions' | 'capture' | 'database' | 'settings'>('dashboard');
  const [transactionViewMode, setTransactionViewMode] = useState<'list' | 'matrix'>('list');
  const [period, setPeriod] = useState<TimePeriod>('year');
  const [showForm, setShowForm] = useState(false);
  const [aiReport, setAiReport] = useState<string | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const CURRENCY = "R";
  
  const [customOperationalCategories, setCustomOperationalCategories] = useState<string[]>([]);

  const allOperationalCategories = useMemo(() => {
    return [...OPERATIONAL_CATEGORIES, ...customOperationalCategories];
  }, [customOperationalCategories]);

  useEffect(() => {
    const loaded = loadTransactions();
    if (loaded.length === 0) {
      const sample = generateSampleData();
      setTransactions(sample);
      saveTransactions(sample);
    } else {
      setTransactions(loaded);
    }

    const loadedCategories = loadCustomCategories();
    setCustomOperationalCategories(loadedCategories);
  }, []);

  const isWithinRange = (dateStr: string, start: Date, end: Date) => {
    const d = new Date(dateStr);
    return d >= start && d <= end;
  };

  const { currentTransactions, previousTransactions } = useMemo(() => {
    const now = new Date();
    let start = new Date();
    let end = new Date();
    let prevStart = new Date();
    let prevEnd = new Date();

    if (period === 'day') {
        start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
        end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
        prevStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 0, 0, 0);
        prevEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 23, 59, 59);
    } else if (period === 'year') {
      const year = now.getFullYear();
      start = new Date(year, 0, 1);
      end = new Date(year, 11, 31, 23, 59, 59);
      prevStart = new Date(year - 1, 0, 1);
      prevEnd = new Date(year - 1, 11, 31, 23, 59, 59);
    } else if (period === 'month') {
      const year = now.getFullYear();
      const month = now.getMonth();
      start = new Date(year, month, 1);
      end = new Date(year, month + 1, 0, 23, 59, 59);
      prevStart = new Date(year, month - 1, 1);
      prevEnd = new Date(year, month, 0, 23, 59, 59);
    } else if (period === 'quarter') {
      const year = now.getFullYear();
      const quarter = Math.floor(now.getMonth() / 3);
      start = new Date(year, quarter * 3, 1);
      end = new Date(year, (quarter + 1) * 3, 0, 23, 59, 59);
      prevStart = new Date(year, (quarter - 1) * 3, 1);
      prevEnd = new Date(year, quarter * 3, 0, 23, 59, 59);
    } else if (period === 'semester') {
        const year = now.getFullYear();
        const isSecond = now.getMonth() >= 6;
        start = new Date(year, isSecond ? 6 : 0, 1);
        end = new Date(year, isSecond ? 11 : 5, isSecond ? 31 : 30, 23, 59, 59);
        prevStart = new Date(year, isSecond ? 0 : -6, 1); 
        prevEnd = new Date(year, isSecond ? 5 : -1, 30, 23, 59, 59);
    } else {
      start = new Date(1970, 0, 1);
      end = new Date(2100, 0, 1);
      prevStart = new Date(1900, 0, 1);
      prevEnd = new Date(1900, 0, 1);
    }

    const current = transactions.filter(t => isWithinRange(t.date, start, end));
    const previous = transactions.filter(t => isWithinRange(t.date, prevStart, prevEnd));

    return { currentTransactions: current, previousTransactions: previous };

  }, [transactions, period]);

  const kpi: KPI = useMemo(() => {
    const calcTotals = (txs: Transaction[]) => {
      const cap = txs.filter(t => t.type === 'Capital').reduce((sum, t) => sum + t.value, 0);
      const op = txs.filter(t => t.type === 'Operational').reduce((sum, t) => sum + t.value, 0);
      return { cap, op };
    };

    const cur = calcTotals(currentTransactions);
    const prev = calcTotals(previousTransactions);

    const calcGrowth = (current: number, previous: number) => {
      if (previous === 0) return 0;
      return ((current - previous) / previous) * 100;
    };
    
    const totalSpend = cur.cap + cur.op;
    // Efficiency Score (Arbitrary: Higher is better, assumes lower opex/capex ratio is "efficient" or just lower spend overall)
    // For visual demo, let's just inverse normalize spend against a budget target (e.g., 1M)
    const efficiency = Math.max(0, Math.min(100, 100 - (totalSpend / 50000)));

    return {
      totalCapitalSpend: cur.cap,
      totalOperationalSpend: cur.op,
      totalSpend: totalSpend,
      efficiencyScore: efficiency,
      capitalTrend: calcGrowth(cur.cap, prev.cap),
      operationalTrend: calcGrowth(cur.op, prev.op),
      overallTrend: calcGrowth(totalSpend, prev.cap + prev.op)
    };
  }, [currentTransactions, previousTransactions]);

  const handleAddTransaction = (transaction: Transaction) => {
    const updated = [transaction, ...transactions];
    setTransactions(updated);
    saveTransactions(updated);
    setAiReport(null); 
  };

  const handleDeleteTransaction = (id: string) => {
      const updated = transactions.filter(t => t.id !== id);
      setTransactions(updated);
      saveTransactions(updated);
      setAiReport(null);
  }

  const handleMatrixUpdate = (type: string, category: string, monthIndex: number, amount: number) => {
    const currentYear = new Date().getFullYear();
    const filtered = transactions.filter(t => {
      const d = new Date(t.date);
      return !(d.getFullYear() === currentYear && d.getMonth() === monthIndex && t.type === type && t.category === category);
    });

    if (amount > 0) {
        const newDate = new Date(currentYear, monthIndex, 1);
        const dateStr = new Date(newDate.getTime() - (newDate.getTimezoneOffset() * 60000)).toISOString().split('T')[0];

        filtered.push({
            id: crypto.randomUUID(),
            date: dateStr,
            value: amount,
            type: type as any,
            category: category,
            location: 'Matrix Adjusted'
        });
    }

    setTransactions(filtered);
    saveTransactions(filtered);
    setAiReport(null);
  };

  const handleMatrixFillForward = (type: string, category: string, startMonthIndex: number, amount: number) => {
      const currentYear = new Date().getFullYear();
      let updated = [...transactions];

      for (let i = startMonthIndex + 1; i <= 11; i++) {
        updated = updated.filter(t => {
            const d = new Date(t.date);
            return !(d.getFullYear() === currentYear && d.getMonth() === i && t.type === type && t.category === category);
        });

        const newDate = new Date(currentYear, i, 1);
        const dateStr = new Date(newDate.getTime() - (newDate.getTimezoneOffset() * 60000)).toISOString().split('T')[0];

        updated.push({
            id: crypto.randomUUID(),
            date: dateStr,
            value: amount,
            type: type as any,
            category: category,
            location: 'Auto-Filled'
        });
      }
      setTransactions(updated);
      saveTransactions(updated);
      setAiReport(null);
  };

  const handleGenerateInsight = async () => {
    setLoadingAi(true);
    setAiReport(null);
    const report = await analyzeFinances(currentTransactions, period, kpi);
    setAiReport(report);
    setLoadingAi(false);
  };

  const handleExportPPT = async () => {
    const reportTitle = window.prompt("Report Title:", "Financial Analysis Report");
    if (reportTitle !== null) {
      try {
        await generatePowerPoint({
          transactions: currentTransactions,
          kpi,
          periodStr: period === 'all' ? 'All Time' : `Current ${period}`,
          currencySymbol: CURRENCY,
          reportTitle: reportTitle || "Finance Report"
        });
      } catch (error) {
        console.error("PPT Generation Error", error);
        alert("Failed to generate PowerPoint.");
      }
    }
  };

  const handleImportCSV = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
          try {
              const imported = await importFromCSV(file);
              if (imported.length > 0) {
                  const updated = [...transactions, ...imported];
                  const unique = Array.from(new Map(updated.map(item => [item.id, item])).values());
                  unique.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
                  
                  setTransactions(unique);
                  saveTransactions(unique);
                  alert(`Successfully imported ${imported.length} transactions.`);
              } else {
                  alert("No valid transactions found in CSV.");
              }
          } catch(err) {
              console.error(err);
              alert("Import failed.");
          }
      }
      if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleAddCategory = (cat: string) => {
    if (!allOperationalCategories.includes(cat)) {
        const updated = [...customOperationalCategories, cat];
        setCustomOperationalCategories(updated);
        saveCustomCategories(updated);
    }
  };

  const handleDeleteCategory = (cat: string) => {
    const updated = customOperationalCategories.filter(c => c !== cat);
    setCustomOperationalCategories(updated);
    saveCustomCategories(updated);
  };

  const handleEditCategory = (oldCat: string, newCat: string) => {
    if (allOperationalCategories.includes(newCat)) return;
    const updatedCats = customOperationalCategories.map(c => c === oldCat ? newCat : c);
    setCustomOperationalCategories(updatedCats);
    saveCustomCategories(updatedCats);

    const updatedTransactions = transactions.map(t => {
        if (t.type === 'Operational' && t.category === oldCat) {
            return { ...t, category: newCat };
        }
        return t;
    });
    setTransactions(updatedTransactions);
    saveTransactions(updatedTransactions);
  };

  return (
    <div className="flex h-screen bg-bi-900 text-slate-100 overflow-hidden font-sans">
      
      {/* Sidebar */}
      <aside className="w-64 bg-bi-800 border-r border-bi-700 flex flex-col hidden md:flex">
        <div className="p-6 border-b border-bi-700">
          <h1 className="text-2xl font-extrabold bg-gradient-to-r from-blue-500 to-green-500 bg-clip-text text-transparent flex items-center gap-2">
            <Wallet className="text-blue-500" /> Financial BI
          </h1>
          <p className="text-xs text-gray-500 mt-1 ml-8">Finance Department</p>
        </div>
        
        <nav className="flex-1 p-4 space-y-2">
          <button 
            onClick={() => setView('dashboard')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${view === 'dashboard' ? 'bg-bi-accent text-white shadow-lg' : 'text-gray-400 hover:bg-bi-700 hover:text-white'}`}
          >
            <LayoutDashboard size={20} /> Budget Intelligence
          </button>
          <button 
            onClick={() => setView('capture')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${view === 'capture' ? 'bg-bi-accent text-white shadow-lg' : 'text-gray-400 hover:bg-bi-700 hover:text-white'}`}
          >
            <PenTool size={20} /> Daily Capture
          </button>
          <button 
            onClick={() => setView('transactions')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${view === 'transactions' ? 'bg-bi-accent text-white shadow-lg' : 'text-gray-400 hover:bg-bi-700 hover:text-white'}`}
          >
            <List size={20} /> Transaction Logs
          </button>
          <button 
            onClick={() => setView('database')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${view === 'database' ? 'bg-bi-accent text-white shadow-lg' : 'text-gray-400 hover:bg-bi-700 hover:text-white'}`}
          >
            <Database size={20} /> Organization Data
          </button>
          <button 
            onClick={() => setView('settings')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${view === 'settings' ? 'bg-bi-accent text-white shadow-lg' : 'text-gray-400 hover:bg-bi-700 hover:text-white'}`}
          >
            <SettingsIcon size={20} /> System Config
          </button>
        </nav>

        <div className="p-4 border-t border-bi-700">
            <div className="text-xs text-gray-500 mb-2 font-semibold">FINANCE OPS</div>
            <div className="space-y-2">
                <input type="file" ref={fileInputRef} onChange={handleImportCSV} accept=".csv" className="hidden" />
                <button 
                    onClick={handleExportPPT}
                    className="w-full flex items-center gap-2 px-4 py-2 text-sm text-orange-400 hover:text-orange-300 hover:bg-bi-700 rounded transition-colors"
                >
                    <Presentation size={16} /> Daily Report (PPT)
                </button>
                <button 
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full flex items-center gap-2 px-4 py-2 text-sm text-cyan-400 hover:text-cyan-300 hover:bg-bi-700 rounded transition-colors"
                >
                    <Upload size={16} /> Import CSV Data
                </button>
                <button 
                    onClick={() => exportToDailyLogExcel(transactions)}
                    className="w-full flex items-center gap-2 px-4 py-2 text-sm text-gray-300 hover:text-white hover:bg-bi-700 rounded transition-colors"
                >
                    <FileSpreadsheet size={16} /> Expense Log (XLS)
                </button>
                <button 
                    onClick={() => exportToMatrixExcel(transactions, new Date().getFullYear(), allOperationalCategories)}
                    className="w-full flex items-center gap-2 px-4 py-2 text-sm text-emerald-400 hover:text-emerald-300 hover:bg-bi-700 rounded transition-colors"
                >
                    <Table2 size={16} /> Budget Matrix
                </button>
            </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden relative">
        <header className="h-16 bg-bi-800/50 backdrop-blur border-b border-bi-700 flex items-center justify-between px-6 z-10 print:hidden">
          <div className="flex items-center gap-4">
            
            {view === 'dashboard' && (
                <div className="flex bg-bi-900 rounded-lg p-1 border border-bi-700">
                    {(['day', 'month', 'quarter', 'semester', 'year', 'all'] as TimePeriod[]).map(p => (
                        <button
                            key={p}
                            onClick={() => setPeriod(p)}
                            className={`px-3 py-1 text-xs font-medium rounded capitalize transition-colors ${period === p ? 'bg-bi-700 text-white shadow-sm' : 'text-gray-400 hover:text-gray-200'}`}
                        >
                            {p}
                        </button>
                    ))}
                </div>
            )}
            
             {view === 'transactions' && (
                <div className="flex bg-bi-900 rounded-lg p-1 border border-bi-700">
                    <button onClick={() => setTransactionViewMode('list')} className={`px-3 py-1 text-xs font-medium rounded flex gap-2 ${transactionViewMode === 'list' ? 'bg-bi-700 text-white' : 'text-gray-400'}`}>
                       <List size={14}/> List
                    </button>
                    <button onClick={() => setTransactionViewMode('matrix')} className={`px-3 py-1 text-xs font-medium rounded flex gap-2 ${transactionViewMode === 'matrix' ? 'bg-bi-700 text-white' : 'text-gray-400'}`}>
                       <Grid3X3 size={14}/> Matrix
                    </button>
                </div>
             )}
          </div>

          <div className="flex items-center gap-3">
             <button 
              onClick={() => setShowForm(true)}
              className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 text-sm font-semibold shadow-lg shadow-emerald-900/20 transition-all"
            >
              <DollarSign size={16} /> <span className="hidden sm:inline">Log Transaction</span>
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-auto p-6 relative">
          
          {view === 'dashboard' ? (
            <div className="max-w-7xl mx-auto space-y-6">
               <div className="flex justify-between items-end print:hidden">
                    <div>
                        <h2 className="text-2xl font-bold text-white">Financial Intelligence Budget</h2>
                        <p className="text-gray-400 text-sm">Real-time expenditure analysis and forecasting</p>
                    </div>
                    
                     <button
                        onClick={handleGenerateInsight}
                        disabled={loadingAi}
                        className="bg-cyan-600/20 border border-cyan-500/50 hover:bg-cyan-600/30 text-cyan-300 px-4 py-2 rounded-lg flex items-center gap-2 text-sm transition-all"
                     >
                        <Bot size={18} /> {loadingAi ? 'Analyzing Data...' : 'Financial AI'}
                     </button>
               </div>

              <Dashboard transactions={currentTransactions} kpi={kpi} period={period} aiReport={aiReport} currencySymbol={CURRENCY} />
            </div>
          ) : view === 'transactions' ? (
            <div className="max-w-7xl mx-auto h-full flex flex-col">
                {transactionViewMode === 'matrix' ? (
                    <div className="h-full">
                        <BudgetMatrix 
                            transactions={transactions} 
                            year={new Date().getFullYear()} 
                            onUpdate={handleMatrixUpdate}
                            onFillForward={handleMatrixFillForward}
                            currencySymbol={CURRENCY}
                            expenseCategories={allOperationalCategories}
                        />
                    </div>
                ) : (
                    <div className="bg-bi-800 rounded-xl border border-bi-700 overflow-hidden shadow-xl">
                        <div className="p-4 border-b border-bi-700 flex justify-between items-center">
                            <h3 className="font-bold text-lg">Transaction Logs</h3>
                            <span className="text-sm text-gray-400">{currentTransactions.length} logs in view</span>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm text-gray-300">
                                <thead className="bg-bi-900 text-gray-400 uppercase text-xs">
                                    <tr>
                                        <th className="px-6 py-3">Date</th>
                                        <th className="px-6 py-3">Type</th>
                                        <th className="px-6 py-3">Category</th>
                                        <th className="px-6 py-3">Cost Center</th>
                                        <th className="px-6 py-3 text-right">Amount ({CURRENCY})</th>
                                        <th className="px-6 py-3 text-center">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-bi-700">
                                    {currentTransactions.map((t) => (
                                        <tr key={t.id} className="hover:bg-bi-700/50 transition-colors">
                                            <td className="px-6 py-4 whitespace-nowrap">{t.date}</td>
                                            <td className="px-6 py-4">
                                                <span className={`px-2 py-1 rounded text-xs font-bold ${t.type === 'Operational' ? 'bg-orange-900 text-orange-300' : 'bg-blue-900 text-blue-300'}`}>
                                                    {t.type === 'Operational' ? 'Opex' : 'Capex'}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4">{t.category}</td>
                                            <td className="px-6 py-4 text-gray-400">
                                                {t.location}
                                                <div className="text-xs text-gray-500">{t.town}</div>
                                            </td>
                                            <td className={`px-6 py-4 text-right font-medium text-white`}>
                                                {t.value.toLocaleString()}
                                            </td>
                                            <td className="px-6 py-4 text-center">
                                                <button onClick={() => handleDeleteTransaction(t.id)} className="text-gray-500 hover:text-red-400 transition-colors"><Trash2 size={16} /></button>
                                            </td>
                                        </tr>
                                    ))}
                                    {currentTransactions.length === 0 && (
                                        <tr><td colSpan={6} className="px-6 py-12 text-center text-gray-500">No records found.</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </div>
          ) : view === 'capture' ? (
              <DailyCapture onAdd={handleAddTransaction} transactions={transactions} />
          ) : view === 'database' ? (
             <CentralDatabase />
          ) : (
            <Settings 
                customCategories={customOperationalCategories}
                onAdd={handleAddCategory}
                onDelete={handleDeleteCategory}
                onEdit={handleEditCategory}
            />
          )}
        </div>
      </main>

      {showForm && (
        <TransactionForm 
            onAdd={handleAddTransaction} 
            onClose={() => setShowForm(false)} 
            currencySymbol={CURRENCY}
            operationalCategories={allOperationalCategories}
        />
      )}
    </div>
  );
};

export default App;
