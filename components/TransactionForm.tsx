
import React, { useState, useEffect } from 'react';
import { Transaction, TransactionType, CAPITAL_CATEGORIES, OPERATIONAL_CATEGORIES, BranchProfile } from '../types';
import { loadBranchProfile } from '../services/storageService';
import { DollarSign, MapPin, Briefcase, Building2 } from 'lucide-react';

interface Props {
  onAdd: (transaction: Transaction) => void;
  onClose: () => void;
  currencySymbol: string;
  operationalCategories?: string[];
}

const TransactionForm: React.FC<Props> = ({ onAdd, onClose, currencySymbol, operationalCategories = OPERATIONAL_CATEGORIES }) => {
  const [type, setType] = useState<TransactionType>('Operational');
  const [value, setValue] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [time, setTime] = useState(new Date().toTimeString().slice(0, 5));
  const [category, setCategory] = useState(operationalCategories[0]);
  
  // Org Data
  const [profile, setProfile] = useState<BranchProfile | null>(null);
  const [department, setDepartment] = useState('');
  const [costCenter, setCostCenter] = useState('');
  
  const [useCustomLocation, setUseCustomLocation] = useState(false);
  
  // Manual
  const [manDept, setManDept] = useState('');
  const [manCostCenter, setManCostCenter] = useState('');
  const [manBranch, setManBranch] = useState('');
  const [manProvince, setManProvince] = useState('');
  const [manCountry, setManCountry] = useState('');

  useEffect(() => {
    setCategory(type === 'Capital' ? CAPITAL_CATEGORIES[0] : operationalCategories[0]);
    const loaded = loadBranchProfile();
    setProfile(loaded);
    
    if (loaded.departments.length > 0) setDepartment(loaded.departments[0]);
    if (loaded.costCenters.length > 0) setCostCenter(loaded.costCenters[0]);
    
    setManBranch(loaded.town);
    setManProvince(loaded.province);
    setManCountry(loaded.country);

  }, [type, operationalCategories]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!value || !date || !category) return;

    let finalLocation = '';
    let finalDept = '';
    let finalCC = '';
    let finalBranch = '';
    let finalProvince = '';
    let finalCountry = '';

    if (!useCustomLocation && profile) {
        finalDept = department;
        finalCC = costCenter;
        finalBranch = profile.town; // Using town as Branch for simplicity
        finalProvince = profile.province;
        finalCountry = profile.country;
    } else {
        finalDept = manDept;
        finalCC = manCostCenter;
        finalBranch = manBranch;
        finalProvince = manProvince;
        finalCountry = manCountry;
    }
    
    finalLocation = `${finalDept} - ${finalCC}`;

    const newTrans: Transaction = {
      id: crypto.randomUUID(),
      date,
      time,
      value: parseFloat(value),
      type,
      category,
      location: finalLocation,
      suburb: finalDept,
      block: finalCC,
      town: finalBranch,
      province: finalProvince,
      country: finalCountry
    };

    onAdd(newTrans);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 backdrop-blur-sm">
      <div className="bg-bi-800 border-2 border-bi-700 p-6 rounded-xl w-full max-w-lg shadow-2xl max-h-[90vh] overflow-y-auto custom-scrollbar">
        <div className="flex justify-between items-center mb-6 border-b border-bi-700 pb-4">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <DollarSign className="text-bi-accent animate-pulse" /> Log Expense
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white">&times;</button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => setType('Operational')}
              className={`p-2 rounded-lg font-bold transition-colors ${type === 'Operational' ? 'bg-orange-600 text-white shadow-lg shadow-orange-900/50' : 'bg-bi-700 text-gray-400'}`}
            >
              Operational (Opex)
            </button>
            <button
              type="button"
              onClick={() => setType('Capital')}
              className={`p-2 rounded-lg font-bold transition-colors ${type === 'Capital' ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/50' : 'bg-bi-700 text-gray-400'}`}
            >
              Capital (Capex)
            </button>
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-1">
              Amount ({currencySymbol})
            </label>
            <input
              type="number"
              step="0.01"
              required
              value={value}
              onChange={(e) => setValue(e.target.value)}
              className="w-full bg-bi-900 border border-bi-700 rounded-lg p-3 text-white focus:border-bi-accent focus:outline-none font-mono"
              placeholder="0.00"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-400 mb-1">Date</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full bg-bi-900 border border-bi-700 rounded-lg p-3 text-white focus:border-bi-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">Time</label>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full bg-bi-900 border border-bi-700 rounded-lg p-3 text-white focus:border-bi-accent focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-1">Expense Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full bg-bi-900 border border-bi-700 rounded-lg p-3 text-white focus:border-bi-accent focus:outline-none"
            >
              {(type === 'Capital' ? CAPITAL_CATEGORIES : operationalCategories).map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          {/* Org Input Section */}
          <div className="bg-bi-900/50 p-3 rounded-lg border border-bi-700/50">
             <div className="flex justify-between items-center mb-2">
                 <label className="text-xs font-bold text-gray-500 uppercase flex items-center gap-1">
                     <Building2 size={12}/> Allocation Details
                 </label>
                 <button 
                    type="button" 
                    onClick={() => setUseCustomLocation(!useCustomLocation)}
                    className="text-xs text-bi-accent hover:underline"
                 >
                     {useCustomLocation ? 'Use Database' : 'Manual Entry'}
                 </button>
             </div>

             {!useCustomLocation && profile ? (
                 <div className="grid grid-cols-2 gap-3">
                     <div>
                         <label className="block text-xs text-gray-400 mb-1">Department</label>
                         <select
                            value={department}
                            onChange={(e) => setDepartment(e.target.value)}
                            className="w-full bg-bi-800 border border-bi-700 rounded p-2 text-white text-sm focus:border-bi-accent focus:outline-none"
                         >
                            {profile.departments.map(s => <option key={s} value={s}>{s}</option>)}
                         </select>
                     </div>
                     <div>
                         <label className="block text-xs text-gray-400 mb-1">Cost Center (GL)</label>
                         <select
                            value={costCenter}
                            onChange={(e) => setCostCenter(e.target.value)}
                            className="w-full bg-bi-800 border border-bi-700 rounded p-2 text-white text-sm focus:border-bi-accent focus:outline-none"
                         >
                            {profile.costCenters.map(b => <option key={b} value={b}>{b}</option>)}
                         </select>
                     </div>
                     <div className="col-span-2 text-xs text-gray-500 flex gap-2">
                        <span>{profile.town}</span>
                        <span>•</span>
                        <span>{profile.province}</span>
                        <span>•</span>
                        <span>{profile.country}</span>
                     </div>
                 </div>
             ) : (
                <div className="grid grid-cols-2 gap-2">
                    <input
                        type="text"
                        value={manCostCenter}
                        onChange={(e) => setManCostCenter(e.target.value)}
                        className="w-full bg-bi-800 border border-bi-700 rounded p-2 text-white text-sm focus:border-bi-accent focus:outline-none"
                        placeholder="GL Code / Cost Center"
                    />
                    <input
                        type="text"
                        value={manDept}
                        onChange={(e) => setManDept(e.target.value)}
                        className="w-full bg-bi-800 border border-bi-700 rounded p-2 text-white text-sm focus:border-bi-accent focus:outline-none"
                        placeholder="Department"
                    />
                     <input
                        type="text"
                        value={manBranch}
                        onChange={(e) => setManBranch(e.target.value)}
                        className="w-full bg-bi-800 border border-bi-700 rounded p-2 text-white text-sm focus:border-bi-accent focus:outline-none"
                        placeholder="Branch"
                    />
                    <input
                        type="text"
                        value={manProvince}
                        onChange={(e) => setManProvince(e.target.value)}
                        className="w-full bg-bi-800 border border-bi-700 rounded p-2 text-white text-sm focus:border-bi-accent focus:outline-none"
                        placeholder="Province"
                    />
                    <input
                        type="text"
                        value={manCountry}
                        onChange={(e) => setManCountry(e.target.value)}
                        className="col-span-2 w-full bg-bi-800 border border-bi-700 rounded p-2 text-white text-sm focus:border-bi-accent focus:outline-none"
                        placeholder="Country"
                    />
                </div>
             )}
          </div>

          <button
            type="submit"
            className="w-full bg-bi-accent hover:bg-blue-500 text-white font-bold py-3 rounded-lg transition-all mt-4 border border-blue-400/30"
          >
            Submit Transaction
          </button>
        </form>
      </div>
    </div>
  );
};

export default TransactionForm;
