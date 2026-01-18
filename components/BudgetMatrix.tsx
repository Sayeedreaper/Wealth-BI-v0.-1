
import React, { useMemo } from 'react';
import { Transaction, TransactionType, CAPITAL_CATEGORIES, OPERATIONAL_CATEGORIES } from '../types';
import { Zap } from 'lucide-react';

interface Props {
  transactions: Transaction[]; 
  year: number;
  onUpdate: (type: TransactionType, category: string, monthIndex: number, amount: number) => void;
  onFillForward: (type: TransactionType, category: string, startMonthIndex: number, amount: number) => void;
  currencySymbol: string;
  expenseCategories?: string[]; 
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

interface MatrixRowProps {
  type: TransactionType;
  category: string;
  year: number;
  matrixData: Record<string, number>;
  onUpdate: (type: TransactionType, category: string, monthIndex: number, amount: number) => void;
  onFillForward: (type: TransactionType, category: string, startMonthIndex: number, amount: number) => void;
  currencySymbol: string;
}

const MatrixRow: React.FC<MatrixRowProps> = ({ type, category, year, matrixData, onUpdate, onFillForward, currencySymbol }) => {
  const getValue = (monthIdx: number) => {
    return matrixData[`${type}-${category}-${monthIdx}`] || 0;
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>, monthIdx: number) => {
    const newVal = parseFloat(e.target.value);
    const oldVal = getValue(monthIdx);
    if (!isNaN(newVal) && newVal !== oldVal) {
      onUpdate(type, category, monthIdx, newVal);
    }
  };

  return (
    <tr className="hover:bg-bi-700/30 transition-colors group">
      <td className="sticky left-0 bg-bi-800 z-10 px-4 py-3 border-r border-bi-700 font-medium text-gray-300 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.5)]">
        <div className="flex items-center justify-between">
            {category}
        </div>
      </td>
      {MONTHS.map((_, idx) => {
        const val = getValue(idx);
        const isCurrentMonth = new Date().getMonth() === idx && new Date().getFullYear() === year;
        
        return (
          <td key={idx} className={`border-r border-bi-700/50 p-0 relative ${isCurrentMonth ? 'bg-bi-700/20' : ''}`}>
             <div className="relative h-full w-full group/cell">
                <input
                    type="number"
                    key={val}
                    defaultValue={val === 0 ? '' : val}
                    placeholder="-"
                    className={`w-full h-full bg-transparent text-right px-2 py-3 focus:bg-bi-900 focus:outline-none focus:ring-1 focus:ring-bi-accent text-sm text-gray-200 placeholder-gray-700 ${type === 'Operational' && val > 20000 ? 'text-red-400 font-bold' : ''}`}
                    onBlur={(e) => handleBlur(e, idx)}
                />
                {val > 0 && idx < 11 && (
                    <button 
                        onClick={() => onFillForward(type, category, idx, val)}
                        title="⚡ Auto-Fill Forward"
                        className="absolute -top-3 -right-3 bg-bi-accent hover:bg-blue-400 text-white rounded-full p-1.5 opacity-0 group-hover/cell:opacity-100 hover:scale-110 transition-all shadow-xl z-20 ring-4 ring-bi-800"
                    >
                        <Zap size={14} fill="currentColor" />
                    </button>
                )}
             </div>
          </td>
        );
      })}
    </tr>
  );
};

const BudgetMatrix: React.FC<Props> = ({ transactions, year, onUpdate, onFillForward, currencySymbol, expenseCategories = OPERATIONAL_CATEGORIES }) => {

  const matrixData = useMemo(() => {
    const data: Record<string, number> = {};
    transactions.forEach(t => {
      const d = new Date(t.date);
      if (d.getFullYear() === year) {
        const key = `${t.type}-${t.category}-${d.getMonth()}`;
        data[key] = (data[key] || 0) + t.value;
      }
    });
    return data;
  }, [transactions, year]);

  return (
    <div className="bg-bi-800 rounded-xl border border-bi-700 overflow-hidden shadow-2xl flex flex-col h-full animate-fade-in">
        <div className="p-4 border-b border-bi-700 bg-bi-800 flex justify-between items-center shrink-0">
            <h3 className="font-bold text-lg flex items-center gap-2">
                <span className="text-bi-accent">Budget Variance Matrix ({currencySymbol})</span>
                <span className="text-gray-500 text-sm font-normal">| {year}</span>
            </h3>
        </div>
        
        <div className="overflow-auto flex-1 custom-scrollbar">
            <table className="w-full border-collapse">
                <thead className="bg-bi-900 sticky top-0 z-20 shadow-md">
                    <tr>
                        <th className="sticky left-0 bg-bi-900 z-30 px-4 py-3 text-left text-xs font-bold text-gray-400 uppercase tracking-wider border-r border-bi-700 min-w-[150px]">
                            Expense Category
                        </th>
                        {MONTHS.map((m, idx) => (
                            <th key={m} className={`px-2 py-3 text-right text-xs font-bold text-gray-400 uppercase tracking-wider min-w-[100px] border-r border-bi-700/50 ${new Date().getMonth() === idx ? 'text-bi-accent' : ''}`}>
                                {m}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody className="divide-y divide-bi-700/50">
                    {/* Capital Section */}
                    <tr className="bg-bi-900/50">
                        <td colSpan={13} className="px-4 py-2 text-xs font-bold text-blue-400 uppercase tracking-wider sticky left-0 bg-bi-900/50 z-10">
                            Capital Expenditures (CAPEX)
                        </td>
                    </tr>
                    {CAPITAL_CATEGORIES.map(cat => (
                        <MatrixRow 
                            key={`prop-${cat}`} 
                            type="Capital" 
                            category={cat} 
                            year={year}
                            matrixData={matrixData}
                            onUpdate={onUpdate}
                            onFillForward={onFillForward}
                            currencySymbol={currencySymbol}
                        />
                    ))}

                    {/* Operational Section */}
                    <tr className="bg-bi-900/50">
                        <td colSpan={13} className="px-4 py-2 text-xs font-bold text-orange-500 uppercase tracking-wider sticky left-0 bg-bi-900/50 z-10 border-t border-bi-700">
                            Operational Expenditures (OPEX)
                        </td>
                    </tr>
                    {expenseCategories.map(cat => (
                        <MatrixRow 
                            key={`viol-${cat}`} 
                            type="Operational" 
                            category={cat} 
                            year={year}
                            matrixData={matrixData}
                            onUpdate={onUpdate}
                            onFillForward={onFillForward}
                            currencySymbol={currencySymbol}
                        />
                    ))}
                    
                    <tr><td colSpan={13} className="h-12"></td></tr>
                </tbody>
            </table>
        </div>
    </div>
  );
};

export default BudgetMatrix;
