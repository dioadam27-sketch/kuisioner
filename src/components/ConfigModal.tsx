import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Settings, X, Info, Trash2, Plus, Save } from 'lucide-react';
import { QuestionnaireConfig } from '../constants/questions';

interface ConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: QuestionnaireConfig;
  onSave: (newConfig: QuestionnaireConfig) => void;
  onOpenDashboard: () => void;
}

export default function ConfigModal({ isOpen, onClose, config, onSave, onOpenDashboard }: ConfigModalProps) {
  const [localConfig, setLocalConfig] = useState<QuestionnaireConfig>(config);
  const [deleteConfirmation, setDeleteConfirmation] = useState<number | null>(null);

  // Update local state when prop changes
  React.useEffect(() => {
    setLocalConfig(config);
  }, [config]);

  const handleSave = () => {
    onSave(localConfig);
    onClose();
  };

  const handleImportPrefilledLink = (url: string) => {
    try {
      const urlObj = new URL(url);
      const params = new URLSearchParams(urlObj.search);
      const newQs = [...localConfig.questions];
      let updated = false;
      
      const entries = Array.from(params.keys()).filter(k => k.startsWith('entry.'));
      entries.forEach((entry, idx) => {
        if (newQs[idx]) {
          newQs[idx].googleEntryId = entry;
          updated = true;
        }
      });
      
      if (updated) {
        setLocalConfig({...localConfig, questions: newQs});
        return true;
      }
    } catch (err) {
      // Invalid URL
    }
    return false;
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
          />
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
          >
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 shrink-0">
              <div className="flex items-center gap-2">
                <Settings size={18} className="text-slate-400" />
                <h3 className="font-semibold text-slate-900">Konfigurasi Google Form</h3>
              </div>
              <div className="flex items-center gap-2">
                <button 
                  onClick={onOpenDashboard}
                  className="text-xs bg-[#16325B] text-white px-3 py-1.5 rounded-lg font-medium hover:bg-[#122a4d] transition-colors flex items-center gap-2"
                >
                  Lihat Statistik
                </button>
                <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
                  <X size={20} />
                </button>
              </div>
            </div>

            <div className="p-8 overflow-y-auto space-y-6">
              {/* Info Box */}
              <div className="bg-blue-50 p-4 rounded-2xl flex gap-3 text-sm text-blue-700 leading-relaxed">
                <Info size={20} className="shrink-0" />
                <p>
                  Untuk menghubungkan dengan Google Form, Anda perlu mendapatkan <b>Form ID</b> dari URL form dan <b>Entry ID</b> untuk setiap pertanyaan. 
                  Gunakan "Get pre-filled link" di Google Forms untuk melihat Entry ID (misal: <code>entry.123456789</code>).
                </p>
              </div>
              
              {/* Import Tool */}
              <div className="space-y-4">
                <div className="bg-blue-50 p-4 rounded-2xl flex gap-3 text-sm text-blue-700 leading-relaxed">
                  <Info size={20} className="shrink-0" />
                  <div className="space-y-2 w-full">
                    <p>
                      <b>Tips Cepat:</b> Gunakan "Get pre-filled link" di Google Forms, isi jawaban contoh untuk semua pertanyaan, lalu klik "Dapatkan Link". Tempel link tersebut di bawah untuk mengisi Entry ID secara otomatis.
                    </p>
                    <input 
                      type="text"
                      placeholder="Tempel Pre-filled Link di sini..."
                      onChange={(e) => {
                        if (handleImportPrefilledLink(e.target.value)) {
                          e.target.value = "Berhasil diimpor!";
                          setTimeout(() => e.target.value = "", 2000);
                        }
                      }}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-blue-200 bg-white outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* General Settings */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Google Form ID</label>
                  <input 
                    type="text" 
                    value={localConfig.formId}
                    onChange={(e) => setLocalConfig({...localConfig, formId: e.target.value})}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-slate-900 focus:border-transparent outline-none transition-all"
                    placeholder="e.g. 1FAIpQLSf..."
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Custom API URL (Optional)</label>
                  <input 
                    type="text" 
                    value={localConfig.customApiUrl || ''}
                    onChange={(e) => setLocalConfig({...localConfig, customApiUrl: e.target.value})}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-slate-900 focus:border-transparent outline-none transition-all"
                    placeholder="https://yourdomain.com/api.php"
                  />
                </div>
                <div className="space-y-1 md:col-span-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Google Sheet CSV URL</label>
                  <input 
                    type="text" 
                    value={localConfig.googleSheetUrl || ''}
                    onChange={(e) => setLocalConfig({...localConfig, googleSheetUrl: e.target.value})}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-slate-900 focus:border-transparent outline-none transition-all"
                    placeholder="https://docs.google.com/spreadsheets/d/.../pub?output=csv"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">File -{'>'} Share -{'>'} Publish to web -{'>'} CSV</p>
                </div>
              </div>
              
              {/* Questions List */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">Daftar Pertanyaan</label>
                  <button 
                    onClick={() => {
                      const newId = `q-${Date.now()}`;
                      setLocalConfig({
                        ...localConfig, 
                        questions: [...localConfig.questions, {
                          id: newId,
                          type: 'text',
                          label: 'Pertanyaan Baru',
                          googleEntryId: '',
                          required: false
                        }]
                      });
                    }}
                    className="text-xs bg-slate-900 text-white px-3 py-1 rounded-full hover:bg-slate-800 transition-all flex items-center gap-1"
                  >
                    <Plus size={12} /> Tambah Pertanyaan
                  </button>
                </div>
                
                {localConfig.questions.map((q, idx) => (
                  <div key={q.id} className="p-5 rounded-2xl border border-slate-100 bg-slate-50/30 space-y-4 relative group/item">
                    <button 
                      onClick={() => {
                        const newQs = localConfig.questions.filter((_, i) => i !== idx);
                        setLocalConfig({...localConfig, questions: newQs});
                      }}
                      className="absolute top-4 right-4 text-slate-300 hover:text-rose-500 transition-colors p-2 hover:bg-rose-50 rounded-full"
                      title="Hapus Pertanyaan"
                    >
                      <Trash2 size={16} />
                    </button>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-400 uppercase">Label Pertanyaan</label>
                        <input 
                          type="text" 
                          value={q.label}
                          onChange={(e) => {
                            const newQs = [...localConfig.questions];
                            newQs[idx].label = e.target.value;
                            setLocalConfig({...localConfig, questions: newQs});
                          }}
                          className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 outline-none focus:ring-1 focus:ring-slate-900"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-400 uppercase">Tipe</label>
                        <select 
                          value={q.type}
                          onChange={(e) => {
                            const newQs = [...localConfig.questions];
                            newQs[idx].type = e.target.value as any;
                            if (newQs[idx].type === 'radio' && !newQs[idx].options) {
                              newQs[idx].options = ['Opsi 1', 'Opsi 2'];
                            }
                            setLocalConfig({...localConfig, questions: newQs});
                          }}
                          className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 outline-none focus:ring-1 focus:ring-slate-900 bg-white"
                        >
                          <option value="text">Teks</option>
                          <option value="number">Angka</option>
                          <option value="radio">Pilihan Ganda</option>
                          <option value="scale">Skala (1-5)</option>
                          <option value="select">Dropdown</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-400 uppercase">Google Entry ID</label>
                        <input 
                          type="text" 
                          value={q.googleEntryId}
                          onChange={(e) => {
                            const newQs = [...localConfig.questions];
                            newQs[idx].googleEntryId = e.target.value;
                            setLocalConfig({...localConfig, questions: newQs});
                          }}
                          className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 outline-none focus:ring-1 focus:ring-slate-900"
                          placeholder="entry.XXXXXXXXX"
                        />
                      </div>
                      <div className="flex items-end pb-2">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input 
                            type="checkbox"
                            checked={q.required}
                            onChange={(e) => {
                              const newQs = [...localConfig.questions];
                              newQs[idx].required = e.target.checked;
                              setLocalConfig({...localConfig, questions: newQs});
                            }}
                            className="w-4 h-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                          />
                          <span className="text-xs font-medium text-slate-600">Wajib Diisi</span>
                        </label>
                      </div>
                    </div>

                    {(q.type === 'radio' || q.type === 'select') && (
                      <div className="space-y-2 pt-2 border-t border-slate-100">
                        <label className="text-[10px] font-bold text-slate-400 uppercase">Opsi Pilihan</label>
                        <div className="flex flex-wrap gap-2">
                          {q.options?.map((opt, optIdx) => (
                            <div key={optIdx} className="flex items-center gap-1 bg-white border border-slate-200 rounded-lg px-2 py-1">
                              <input 
                                type="text"
                                value={opt}
                                onChange={(e) => {
                                  const newQs = [...localConfig.questions];
                                  const newOpts = [...(newQs[idx].options || [])];
                                  newOpts[optIdx] = e.target.value;
                                  newQs[idx].options = newOpts;
                                  setLocalConfig({...localConfig, questions: newQs});
                                }}
                                className="text-xs outline-none w-20"
                              />
                              <button 
                                onClick={() => {
                                  const newQs = [...localConfig.questions];
                                  newQs[idx].options = newQs[idx].options?.filter((_, i) => i !== optIdx);
                                  setLocalConfig({...localConfig, questions: newQs});
                                }}
                                className="text-slate-300 hover:text-rose-500"
                              >
                                <X size={12} />
                              </button>
                            </div>
                          ))}
                          <button 
                            onClick={() => {
                              const newQs = [...localConfig.questions];
                              newQs[idx].options = [...(newQs[idx].options || []), `Opsi ${newQs[idx].options?.length || 0 + 1}`];
                              setLocalConfig({...localConfig, questions: newQs});
                            }}
                            className="text-[10px] font-bold text-slate-400 hover:text-slate-900 px-2 py-1"
                          >
                            + Tambah Opsi
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
              
              <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-end shrink-0 sticky bottom-0">
                <button 
                  onClick={handleSave}
                  className="bg-slate-900 text-white px-6 py-2 rounded-full font-medium hover:bg-slate-800 transition-all flex items-center gap-2"
                >
                  <Save size={16} /> Simpan Perubahan
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
