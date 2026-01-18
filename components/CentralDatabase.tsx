
import React, { useState, useEffect } from 'react';
import { BranchProfile } from '../types';
import { saveBranchProfile, loadBranchProfile } from '../services/storageService';
import { Database, Save, MapPin, Building, Globe, Plus, Trash2, Building2 } from 'lucide-react';

const CentralDatabase: React.FC = () => {
  const [profile, setProfile] = useState<BranchProfile>({
    branchName: '',
    country: '',
    province: '',
    town: '',
    departments: [],
    costCenters: []
  });

  const [newDept, setNewDept] = useState('');
  const [newCostCenter, setNewCostCenter] = useState('');

  useEffect(() => {
    const loaded = loadBranchProfile();
    setProfile(loaded);
  }, []);

  const handleSave = () => {
    saveBranchProfile(profile);
    alert('Branch Database Updated Successfully');
  };

  const addDepartment = () => {
    if (newDept && !profile.departments.includes(newDept)) {
      setProfile({ ...profile, departments: [...profile.departments, newDept] });
      setNewDept('');
    }
  };

  const removeDepartment = (dept: string) => {
    setProfile({ ...profile, departments: profile.departments.filter(s => s !== dept) });
  };

  const addCostCenter = () => {
    if (newCostCenter && !profile.costCenters.includes(newCostCenter)) {
      setProfile({ ...profile, costCenters: [...profile.costCenters, newCostCenter] });
      setNewCostCenter('');
    }
  };

  const removeCostCenter = (cc: string) => {
    setProfile({ ...profile, costCenters: profile.costCenters.filter(b => b !== cc) });
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-fade-in pb-12">
      <div className="flex justify-between items-center border-b border-bi-700 pb-4 mb-6">
        <div>
            <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                <Database className="text-bi-accent" /> Organizational Structure
            </h2>
            <p className="text-gray-400 text-sm">Branch Configuration & Cost Center Definitions</p>
        </div>
        <button 
            onClick={handleSave}
            className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded-lg font-bold flex items-center gap-2 transition-all shadow-lg shadow-green-900/20"
        >
            <Save size={18} /> Save Config
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Station Profile */}
        <div className="bg-bi-800 p-6 rounded-xl border border-bi-700 shadow-xl lg:col-span-1">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <Building size={18} className="text-blue-400"/> Branch Profile
            </h3>
            <div className="space-y-4">
                <div>
                    <label className="block text-xs text-gray-500 uppercase font-bold mb-1">Branch Name</label>
                    <input 
                        type="text" 
                        value={profile.branchName}
                        onChange={e => setProfile({...profile, branchName: e.target.value})}
                        className="w-full bg-bi-900 border border-bi-700 rounded p-2 text-white focus:border-bi-accent focus:outline-none"
                    />
                </div>
                <div>
                    <label className="block text-xs text-gray-500 uppercase font-bold mb-1">Country</label>
                    <input 
                        type="text" 
                        value={profile.country}
                        onChange={e => setProfile({...profile, country: e.target.value})}
                        className="w-full bg-bi-900 border border-bi-700 rounded p-2 text-white focus:border-bi-accent focus:outline-none"
                    />
                </div>
                <div>
                    <label className="block text-xs text-gray-500 uppercase font-bold mb-1">Province</label>
                    <input 
                        type="text" 
                        value={profile.province}
                        onChange={e => setProfile({...profile, province: e.target.value})}
                        className="w-full bg-bi-900 border border-bi-700 rounded p-2 text-white focus:border-bi-accent focus:outline-none"
                    />
                </div>
                <div>
                    <label className="block text-xs text-gray-500 uppercase font-bold mb-1">Town / City</label>
                    <input 
                        type="text" 
                        value={profile.town}
                        onChange={e => setProfile({...profile, town: e.target.value})}
                        className="w-full bg-bi-900 border border-bi-700 rounded p-2 text-white focus:border-bi-accent focus:outline-none"
                    />
                </div>
            </div>
        </div>

        {/* Departments Management */}
        <div className="bg-bi-800 p-6 rounded-xl border border-bi-700 shadow-xl lg:col-span-1">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <Building2 size={18} className="text-purple-400"/> Operational Departments
            </h3>
            <div className="flex gap-2 mb-4">
                <input 
                    type="text" 
                    value={newDept}
                    onChange={e => setNewDept(e.target.value)}
                    placeholder="Add Department..."
                    className="flex-1 bg-bi-900 border border-bi-700 rounded p-2 text-white text-sm focus:border-bi-accent focus:outline-none"
                />
                <button onClick={addDepartment} className="bg-bi-700 hover:bg-bi-600 text-white p-2 rounded">
                    <Plus size={18} />
                </button>
            </div>
            <div className="space-y-2 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                {profile.departments.map(sub => (
                    <div key={sub} className="flex justify-between items-center bg-bi-900/50 p-2 rounded border border-bi-700/50">
                        <span className="text-sm text-gray-300">{sub}</span>
                        <button onClick={() => removeDepartment(sub)} className="text-gray-500 hover:text-red-400">
                            <Trash2 size={14} />
                        </button>
                    </div>
                ))}
                {profile.departments.length === 0 && <p className="text-gray-500 text-sm italic">No departments defined.</p>}
            </div>
        </div>

        {/* Cost Centers Management */}
        <div className="bg-bi-800 p-6 rounded-xl border border-bi-700 shadow-xl lg:col-span-1">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <Globe size={18} className="text-cyan-400"/> Cost Centers (GL)
            </h3>
            <p className="text-xs text-gray-400 mb-4">Define active General Ledger codes for precise tracking.</p>
            
            <div className="flex gap-2 mb-4">
                <input 
                    type="text" 
                    value={newCostCenter}
                    onChange={e => setNewCostCenter(e.target.value)}
                    placeholder="GL Code (e.g. GL-1200)"
                    className="flex-1 bg-bi-900 border border-bi-700 rounded p-2 text-white text-sm focus:border-bi-accent focus:outline-none"
                />
                <button onClick={addCostCenter} className="bg-bi-700 hover:bg-bi-600 text-white p-2 rounded">
                    <Plus size={18} />
                </button>
            </div>
            <div className="grid grid-cols-2 gap-2 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                {profile.costCenters.map(cc => (
                    <div key={cc} className="flex justify-between items-center bg-bi-900/50 p-2 rounded border border-bi-700/50">
                        <span className="text-sm text-gray-300 font-mono">{cc}</span>
                        <button onClick={() => removeCostCenter(cc)} className="text-gray-500 hover:text-red-400">
                            <Trash2 size={14} />
                        </button>
                    </div>
                ))}
                 {profile.costCenters.length === 0 && <p className="col-span-2 text-gray-500 text-sm italic">No cost centers defined.</p>}
            </div>
        </div>
      </div>
    </div>
  );
};

export default CentralDatabase;
