
import React, { useState } from 'react';
import { Plus, Trash2, Edit2, Check, X } from 'lucide-react';
import { OPERATIONAL_CATEGORIES } from '../types';

interface Props {
  customCategories: string[];
  onAdd: (category: string) => void;
  onDelete: (category: string) => void;
  onEdit: (oldCategory: string, newCategory: string) => void;
}

const Settings: React.FC<Props> = ({ customCategories, onAdd, onDelete, onEdit }) => {
  const [newCategory, setNewCategory] = useState('');
  const [editingCategory, setEditingCategory] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (newCategory.trim()) {
      onAdd(newCategory.trim());
      setNewCategory('');
    }
  };

  const startEdit = (cat: string) => {
    setEditingCategory(cat);
    setEditValue(cat);
  };

  const saveEdit = () => {
    if (editingCategory && editValue.trim() && editValue !== editingCategory) {
      onEdit(editingCategory, editValue.trim());
    }
    setEditingCategory(null);
  };

  return (
    <div className="max-w-4xl mx-auto animate-fade-in">
      <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
         System Configuration
      </h2>
      
      <div className="bg-bi-800 rounded-xl border border-bi-700 p-6 shadow-xl mb-8">
        <h3 className="text-lg font-semibold text-white mb-4">Manage Operational Expense Categories</h3>
        <p className="text-gray-400 text-sm mb-6">Customize the Opex classification system. Default GAAP categories cannot be removed.</p>

        <form onSubmit={handleAdd} className="flex gap-2 mb-6">
          <input
            type="text"
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            placeholder="New Expense Category..."
            className="flex-1 bg-bi-900 border border-bi-700 rounded-lg p-3 text-white focus:border-bi-accent focus:outline-none"
          />
          <button 
            type="submit"
            disabled={!newCategory.trim()}
            className="bg-bi-accent hover:bg-blue-600 text-white px-6 rounded-lg font-semibold disabled:opacity-50 transition-colors flex items-center gap-2"
          >
            <Plus size={18} /> Add
          </button>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Default Categories */}
            <div className="space-y-2">
                <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">GAAP Standards</h4>
                {OPERATIONAL_CATEGORIES.map(cat => (
                    <div key={cat} className="flex items-center justify-between p-3 bg-bi-900/50 rounded-lg border border-bi-700/50 text-gray-400 cursor-not-allowed opacity-70">
                        <span>{cat}</span>
                        <span className="text-xs bg-bi-700 px-2 py-1 rounded">Standard</span>
                    </div>
                ))}
            </div>

            {/* Custom Categories */}
             <div className="space-y-2">
                <h4 className="text-xs font-bold text-bi-accent uppercase tracking-wider mb-2">Custom Cost Headers</h4>
                {customCategories.length === 0 && (
                    <div className="text-gray-500 text-sm italic p-2">No custom categories defined.</div>
                )}
                {customCategories.map(cat => (
                    <div key={cat} className="flex items-center justify-between p-3 bg-bi-900 rounded-lg border border-bi-700 text-white group hover:border-bi-accent transition-colors">
                        {editingCategory === cat ? (
                             <div className="flex items-center gap-2 flex-1">
                                <input 
                                    autoFocus
                                    value={editValue}
                                    onChange={(e) => setEditValue(e.target.value)}
                                    className="bg-bi-800 border border-bi-700 rounded px-2 py-1 text-sm text-white w-full focus:outline-none focus:border-bi-accent"
                                />
                                <button onClick={saveEdit} className="text-green-400 hover:text-green-300"><Check size={16}/></button>
                                <button onClick={() => setEditingCategory(null)} className="text-red-400 hover:text-red-300"><X size={16}/></button>
                             </div>
                        ) : (
                            <>
                                <span>{cat}</span>
                                <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button onClick={() => startEdit(cat)} className="text-gray-400 hover:text-bi-accent p-1"><Edit2 size={16}/></button>
                                    <button onClick={() => onDelete(cat)} className="text-gray-400 hover:text-red-500 p-1"><Trash2 size={16}/></button>
                                </div>
                            </>
                        )}
                    </div>
                ))}
            </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
