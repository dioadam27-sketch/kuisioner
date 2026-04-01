import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ChevronRight, 
  ChevronLeft, 
  CheckCircle2, 
  Send, 
  Info, 
  GraduationCap,
  Settings,
  X,
  ChevronDown,
  AlertCircle,
  Trash2,
  BarChart,
  Loader2
} from 'lucide-react';
import { cn } from './lib/utils';
import { DEFAULT_CONFIG, Question } from './constants/questions';
import Dashboard from './components/Dashboard';
import ConfigModal from './components/ConfigModal';

export default function App() {
  const [currentStep, setCurrentStep] = useState(-1); // -1 is landing, 0+ are questions, -2 is success
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showConfig, setShowConfig] = useState(false);
  const [showDashboard, setShowDashboard] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState(false);
  const [formConfig, setFormConfig] = useState(DEFAULT_CONFIG);
  const [errorPopup, setErrorPopup] = useState<string | null>(null);
  const [deleteConfirmation, setDeleteConfirmation] = useState<number | null>(null);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Fetch config from API on load
  useEffect(() => {
    const fetchConfig = async () => {
      if (!DEFAULT_CONFIG.customApiUrl) {
        return;
      }
      try {
        const response = await fetch(`${DEFAULT_CONFIG.customApiUrl}?action=get_config`);
        if (!response.ok) return;
        const result = await response.json();
        if (result.status === 'success') {
          setFormConfig(result.data);
        }
      } catch (err) {
        console.error('Failed to fetch config from API:', err);
      }
    };
    fetchConfig();
  }, []);

  const handleSaveToDatabase = async () => {
    const apiUrl = formConfig.customApiUrl || DEFAULT_CONFIG.customApiUrl;
    if (!apiUrl) {
      alert('Harap masukkan URL API Anda terlebih dahulu di kolom "Custom API URL".');
      return;
    }
    setIsSaving(true);
    try {
      const response = await fetch(`${apiUrl}?action=save_config&api_key=112233`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formConfig,
          customApiUrl: apiUrl // Ensure we send the URL back
        })
      });
      const result = await response.json();
      if (result.status === 'success') {
        alert('Konfigurasi berhasil disimpan ke database!');
      } else {
        alert('Gagal menyimpan: ' + result.message);
      }
    } catch (err) {
      console.error('Failed to save config to API:', err);
      alert('Gagal terhubung ke server database. Pastikan api.php sudah diupload dan dikonfigurasi.');
    } finally {
      setIsSaving(false);
    }
  };

  const questions = formConfig.questions;
  const totalSteps = questions.length;

  const handleNext = () => {
    if (currentStep < totalSteps - 1) {
      setCurrentStep(prev => prev + 1);
    } else {
      handleSubmit();
    }
  };

  const handleBack = () => {
    if (currentStep > -1) {
      setCurrentStep(prev => prev - 1);
    }
  };

  const handleExit = () => {
    setShowExitConfirm(true);
  };

  const confirmExit = () => {
    setAnswers({});
    setCurrentStep(-1);
    setShowExitConfirm(false);
  };

  const updateAnswer = (questionId: string, value: any) => {
    setAnswers(prev => ({ ...prev, [questionId]: value }));
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    
    const formData = new FormData();
    questions.forEach(q => {
      const answer = answers[q.id];
      if (answer !== undefined) {
        if (Array.isArray(answer)) {
          answer.forEach(val => formData.append(q.googleEntryId, val));
        } else {
          formData.append(q.googleEntryId, answer);
        }
      }
    });

    try {
      // 1. Validate & Save to Custom API first (if configured)
      if (formConfig.customApiUrl) {
        const apiResponse = await fetch(formConfig.customApiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            api_key: '112233',
            form_id: formConfig.formId,
            answers: questions.reduce((acc, q) => {
              acc[q.label] = answers[q.id];
              return acc;
            }, {} as Record<string, any>)
          })
        });

        const apiResult = await apiResponse.json();
        
        if (apiResult.status === 'error') {
          throw new Error(apiResult.message);
        }
      }

      // 2. If API check passed, submit to Google Forms
      // Google Forms submission URL
      const formUrl = `https://docs.google.com/forms/d/e/${formConfig.formId}/formResponse`;
      
      await fetch(formUrl, {
        method: 'POST',
        mode: 'no-cors',
        body: formData
      });
      
      setCurrentStep(-2);
    } catch (error: any) {
      console.error('Submission error:', error);
      setErrorPopup(error.message || 'Terjadi kesalahan saat mengirim kuesioner.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const isStepValid = () => {
    if (currentStep < 0) return true;
    const q = questions[currentStep];
    if (!q.required) return true;
    const answer = answers[q.id];
    return answer !== undefined && answer !== '' && (Array.isArray(answer) ? answer.length > 0 : true);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 md:p-8 bg-[#F8F9FA] border-t-[16px] border-[#FFC000]">
      {/* Header / Logo */}
      <div className="absolute top-8 left-8 flex items-center gap-3">
        <img 
          src="https://pkkii.pendidikan.unair.ac.id/website/logoputih.png" 
          alt="Logo Direktorat Pendidikan" 
          className="w-12 h-12 object-contain rounded-lg"
        />
        <div className="flex flex-col">
          <span className="font-bold text-lg tracking-tight text-[#16325B] leading-tight">Direktorat Pendidikan</span>
          <span className="text-xs font-medium text-slate-500">PDB (Pembelajaran Dasar Bersama)</span>
        </div>
      </div>

      {/* Config Toggle */}
      <button 
        onClick={() => {
          if (isAdmin) {
            setShowConfig(true);
          } else {
            setShowLogin(true);
          }
        }}
        className="absolute top-8 right-8 p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-400 hover:text-slate-600"
        title="Konfigurasi Google Form"
      >
        <Settings size={20} />
      </button>

      <main className="w-full max-w-2xl">
        <AnimatePresence mode="wait">
          {currentStep === -1 && (
            <motion.div
              key="landing"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="text-center space-y-8"
            >
              <div className="space-y-4">
                <h1 className="text-5xl md:text-6xl font-serif font-medium text-[#16325B] leading-tight">
                  {formConfig.title}
                </h1>
              </div>
              <button
                onClick={() => setCurrentStep(0)}
                className="group relative inline-flex items-center gap-3 bg-[#16325B] text-white px-8 py-4 rounded-full font-bold overflow-hidden transition-all hover:pr-12 active:scale-95 hover:bg-[#122a4d] shadow-lg shadow-blue-900/20"
              >
                <span>Mulai Kuesioner</span>
                <ChevronRight className="absolute right-4 opacity-0 group-hover:opacity-100 transition-all" size={20} />
              </button>
            </motion.div>
          )}

          {currentStep >= 0 && currentStep < totalSteps && (
            <motion.div
              key={`q-${currentStep}`}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="bg-[#16325B] rounded-3xl p-8 md:p-12 shadow-xl border border-[#16325B]"
            >
              <div className="mb-12 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <button 
                    onClick={handleExit}
                    className="p-2 rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
                    title="Keluar Kuesioner"
                  >
                    <X size={16} />
                  </button>
                  <span className="text-xs font-mono font-medium uppercase tracking-widest text-slate-300">
                    Pertanyaan {currentStep + 1} dari {totalSteps}
                  </span>
                </div>
                <div className="h-1 w-32 bg-slate-700 rounded-full overflow-hidden">
                  <motion.div 
                    className="h-full bg-[#FFC000]"
                    initial={{ width: 0 }}
                    animate={{ width: `${((currentStep + 1) / totalSteps) * 100}%` }}
                  />
                </div>
              </div>

              <div className="space-y-8">
                <div className="space-y-2">
                  <h2 className="text-2xl md:text-3xl font-medium text-white">
                    {questions[currentStep].label}
                    {questions[currentStep].required && <span className="text-[#FFC000] ml-1">*</span>}
                  </h2>
                  {questions[currentStep].description && (
                    <p className="text-slate-300">{questions[currentStep].description}</p>
                  )}
                </div>

                <div className="min-h-[200px]">
                  {renderQuestionInput(questions[currentStep], answers, updateAnswer)}
                </div>

                <div className="flex items-center justify-between pt-8 border-t border-white/10">
                  <button
                    onClick={handleBack}
                    className="flex items-center gap-2 text-slate-300 hover:text-white transition-colors font-medium"
                  >
                    <ChevronLeft size={20} />
                    <span>Kembali</span>
                  </button>
                  <button
                    onClick={handleNext}
                    disabled={!isStepValid() || isSubmitting}
                    className={cn(
                      "flex items-center gap-2 px-8 py-3 rounded-full font-bold transition-all",
                      isStepValid() 
                        ? "bg-[#FFC000] text-[#16325B] hover:shadow-lg active:scale-95 hover:bg-[#e6ad00]" 
                        : "bg-slate-700 text-slate-500 cursor-not-allowed"
                    )}
                  >
                    {currentStep === totalSteps - 1 ? (
                      <>
                        <span>{isSubmitting ? 'Mengirim...' : 'Kirim'}</span>
                        <Send size={18} />
                      </>
                    ) : (
                      <>
                        <span>Lanjut</span>
                        <ChevronRight size={18} />
                      </>
                    )}
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {currentStep === -2 && (
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center space-y-6"
            >
              <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-8">
                <CheckCircle2 size={40} />
              </div>
              <h2 className="text-4xl font-serif font-medium text-[#16325B]">Terima Kasih!</h2>
              <p className="text-slate-500 max-w-md mx-auto">
                Jawaban Anda telah berhasil dikirim. Kontribusi Anda sangat berarti bagi pengembangan kampus kami.
              </p>
              <button
                onClick={() => {
                  setAnswers({});
                  setCurrentStep(-1);
                }}
                className="text-[#16325B] font-medium underline underline-offset-8 hover:text-[#122a4d] transition-colors"
              >
                Isi kuesioner lagi
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Error Popup Modal */}
      <AnimatePresence>
        {errorPopup && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setErrorPopup(null)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-sm bg-white rounded-3xl shadow-2xl overflow-hidden p-8 space-y-6 text-center"
            >
              <div className="w-16 h-16 bg-rose-100 text-rose-500 rounded-full flex items-center justify-center mx-auto">
                <AlertCircle size={32} />
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-bold text-[#16325B]">Gagal Mengirim</h3>
                <p className="text-slate-500">{errorPopup}</p>
              </div>
              <button 
                onClick={() => setErrorPopup(null)}
                className="w-full bg-[#16325B] text-white py-3 rounded-xl font-medium hover:bg-[#122a4d] transition-all active:scale-95"
              >
                Tutup
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal - Moved inside ConfigModal but kept here for now if needed globally, though ConfigModal handles its own deletions now. 
          Actually, ConfigModal has its own state for deletion, so we can remove this global one if it was only used for config.
          Checking usage: setDeleteConfirmation was used in the config modal part. 
          Since we moved config modal to a separate component, we can remove this block.
      */}

      {/* Admin Login Modal */}
      <AnimatePresence>
        {showLogin && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowLogin(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-sm bg-white rounded-3xl shadow-2xl overflow-hidden p-8 space-y-6"
            >
              <div className="text-center space-y-2">
                <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto text-slate-900">
                  <Settings size={24} />
                </div>
                <h3 className="text-xl font-bold text-slate-900">Admin Login</h3>
                <p className="text-sm text-slate-500">Masukkan password untuk mengakses pengaturan.</p>
              </div>

              <div className="space-y-4">
                <div className="space-y-1">
                  <input 
                    type="password" 
                    value={loginPassword}
                    onChange={(e) => {
                      setLoginPassword(e.target.value);
                      setLoginError(false);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        if (loginPassword === '112233') {
                          setIsAdmin(true);
                          setShowLogin(false);
                          setShowConfig(true);
                          setLoginPassword('');
                        } else {
                          setLoginError(true);
                        }
                      }
                    }}
                    placeholder="Password"
                    className={cn(
                      "w-full px-4 py-3 rounded-xl border outline-none transition-all text-center text-lg tracking-widest",
                      loginError ? "border-rose-500 bg-rose-50" : "border-slate-200 focus:ring-2 focus:ring-slate-900 focus:border-transparent"
                    )}
                    autoFocus
                  />
                  {loginError && <p className="text-xs text-rose-500 text-center font-medium">Password salah!</p>}
                </div>
                <button 
                  onClick={() => {
                    if (loginPassword === '112233') {
                      setIsAdmin(true);
                      setShowLogin(false);
                      setShowConfig(true);
                      setLoginPassword('');
                    } else {
                      setLoginError(true);
                    }
                  }}
                  className="w-full bg-slate-900 text-white py-3 rounded-xl font-medium hover:bg-slate-800 transition-all active:scale-95"
                >
                  Login
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Exit Confirmation Modal */}
      <AnimatePresence>
        {showExitConfirm && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowExitConfirm(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-sm bg-white rounded-3xl shadow-2xl p-8 text-center space-y-6"
            >
              <div className="w-16 h-16 bg-rose-50 text-rose-500 rounded-full flex items-center justify-center mx-auto">
                <AlertCircle size={32} />
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-bold text-slate-900">Keluar Kuesioner?</h3>
                <p className="text-sm text-slate-500 leading-relaxed">
                  Apakah Anda yakin ingin keluar? Semua jawaban yang telah Anda isi akan hilang.
                </p>
              </div>
              <div className="flex gap-3">
                <button 
                  onClick={() => setShowExitConfirm(false)}
                  className="flex-1 px-4 py-3 rounded-xl border border-slate-200 text-slate-600 font-medium hover:bg-slate-50 transition-colors"
                >
                  Batal
                </button>
                <button 
                  onClick={confirmExit}
                  className="flex-1 px-4 py-3 rounded-xl bg-rose-500 text-white font-medium hover:bg-rose-600 transition-colors shadow-lg shadow-rose-200"
                >
                  Ya, Keluar
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Config Modal */}
      <AnimatePresence>
        {showConfig && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowConfig(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              {showDashboard ? (
                <div className="flex-1 overflow-y-auto p-6">
                  <Dashboard 
                    apiUrl={formConfig.customApiUrl || ''} 
                    formId={formConfig.formId}
                    googleSheetUrl={formConfig.googleSheetUrl}
                    onBack={() => setShowDashboard(false)}
                  />
                </div>
              ) : (
                <>
                  <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 shrink-0">
                    <div className="flex items-center gap-2">
                      <Settings size={18} className="text-slate-400" />
                      <h3 className="font-semibold text-slate-900">Konfigurasi Google Form</h3>
                    </div>
                    <div className="flex items-center gap-2">
                      <button 
                        onClick={() => setShowDashboard(true)}
                        className="text-xs bg-[#16325B] text-white px-3 py-1.5 rounded-lg font-medium hover:bg-[#122a4d] transition-colors flex items-center gap-2"
                      >
                        <BarChart size={14} />
                        Lihat Statistik
                      </button>
                      <button onClick={() => setShowConfig(false)} className="text-slate-400 hover:text-slate-600">
                        <X size={20} />
                      </button>
                    </div>
                  </div>
                  <div className="p-8 overflow-y-auto space-y-6">
                    <div className="flex justify-end">
                      <button 
                        onClick={handleSaveToDatabase}
                        disabled={isSaving}
                        className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-xl text-sm font-bold hover:bg-emerald-700 transition-colors disabled:opacity-50"
                      >
                        {isSaving ? <Loader2 className="animate-spin" size={16} /> : <CheckCircle2 size={16} />}
                        Simpan ke Database
                      </button>
                    </div>
                <div className="bg-blue-50 p-4 rounded-2xl flex gap-3 text-sm text-blue-700 leading-relaxed">
                  <Info size={20} className="shrink-0" />
                  <p>
                    Untuk menghubungkan dengan Google Form, Anda perlu mendapatkan <b>Form ID</b> dari URL form dan <b>Entry ID</b> untuk setiap pertanyaan. 
                    Gunakan "Get pre-filled link" di Google Forms untuk melihat Entry ID (misal: <code>entry.123456789</code>).
                  </p>
                </div>
                
                <div className="space-y-4">
                  <div className="bg-blue-50 p-4 rounded-2xl flex gap-3 text-sm text-blue-700 leading-relaxed">
                    <Info size={20} className="shrink-0" />
                    <div className="space-y-2">
                      <p>
                        <b>Tips Cepat:</b> Gunakan "Get pre-filled link" di Google Forms, isi jawaban contoh untuk semua pertanyaan, lalu klik "Dapatkan Link". Tempel link tersebut di bawah untuk mengisi Entry ID secara otomatis.
                      </p>
                      <input 
                        type="text"
                        placeholder="Tempel Pre-filled Link di sini..."
                        onChange={(e) => {
                          const url = e.target.value;
                          try {
                            const urlObj = new URL(url);
                            const params = new URLSearchParams(urlObj.search);
                            const newQs = [...formConfig.questions];
                            let updated = false;
                            
                            // Simple heuristic: match entries in order or just find all entries
                            const entries = Array.from(params.keys()).filter(k => k.startsWith('entry.'));
                            entries.forEach((entry, idx) => {
                              if (newQs[idx]) {
                                newQs[idx].googleEntryId = entry;
                                updated = true;
                              }
                            });
                            
                            if (updated) {
                              setFormConfig({...formConfig, questions: newQs});
                              e.target.value = "Berhasil diimpor!";
                              setTimeout(() => e.target.value = "", 2000);
                            }
                          } catch (err) {
                            // Invalid URL, ignore
                          }
                        }}
                        className="w-full px-3 py-2 text-xs rounded-lg border border-blue-200 bg-white outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </div>
                  </div>
                </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Google Form ID</label>
                      <input 
                        type="text" 
                        value={formConfig.formId}
                        onChange={(e) => setFormConfig({...formConfig, formId: e.target.value})}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-slate-900 focus:border-transparent outline-none transition-all"
                        placeholder="e.g. 1FAIpQLSf..."
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Custom API URL (Optional)</label>
                      <input 
                        type="text" 
                        value={formConfig.customApiUrl}
                        onChange={(e) => setFormConfig({...formConfig, customApiUrl: e.target.value})}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-slate-900 focus:border-transparent outline-none transition-all"
                        placeholder="https://yourdomain.com/api.php"
                      />
                    </div>
                    <div className="space-y-1 md:col-span-2">
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Google Sheet CSV URL</label>
                      <input 
                        type="text" 
                        value={formConfig.googleSheetUrl || ''}
                        onChange={(e) => setFormConfig({...formConfig, googleSheetUrl: e.target.value})}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-slate-900 focus:border-transparent outline-none transition-all"
                        placeholder="https://docs.google.com/spreadsheets/d/.../pub?output=csv"
                      />
                      <p className="text-[10px] text-slate-400 mt-1">File -{'>'} Share -{'>'} Publish to web -{'>'} CSV</p>
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">Daftar Pertanyaan</label>
                      <button 
                        onClick={() => {
                          const newId = `q-${Date.now()}`;
                          setFormConfig({
                            ...formConfig, 
                            questions: [...formConfig.questions, {
                              id: newId,
                              type: 'text',
                              label: 'Pertanyaan Baru',
                              googleEntryId: '',
                              required: false
                            }]
                          });
                        }}
                        className="text-xs bg-slate-900 text-white px-3 py-1 rounded-full hover:bg-slate-800 transition-all"
                      >
                        + Tambah Pertanyaan
                      </button>
                    </div>
                    
                    {formConfig.questions.map((q, idx) => (
                      <div key={q.id} className="p-5 rounded-2xl border border-slate-100 bg-slate-50/30 space-y-4 relative group/item">
                        <button 
                          onClick={() => setDeleteConfirmation(idx)}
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
                                const newQs = [...formConfig.questions];
                                newQs[idx].label = e.target.value;
                                setFormConfig({...formConfig, questions: newQs});
                              }}
                              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 outline-none focus:ring-1 focus:ring-slate-900"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[10px] font-bold text-slate-400 uppercase">Tipe</label>
                            <select 
                              value={q.type}
                              onChange={(e) => {
                                const newQs = [...formConfig.questions];
                                newQs[idx].type = e.target.value as any;
                                if (newQs[idx].type === 'radio' && !newQs[idx].options) {
                                  newQs[idx].options = ['Opsi 1', 'Opsi 2'];
                                }
                                setFormConfig({...formConfig, questions: newQs});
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
                                const newQs = [...formConfig.questions];
                                newQs[idx].googleEntryId = e.target.value;
                                setFormConfig({...formConfig, questions: newQs});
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
                                  const newQs = [...formConfig.questions];
                                  newQs[idx].required = e.target.checked;
                                  setFormConfig({...formConfig, questions: newQs});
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
                                      const newQs = [...formConfig.questions];
                                      const newOpts = [...(newQs[idx].options || [])];
                                      newOpts[optIdx] = e.target.value;
                                      newQs[idx].options = newOpts;
                                      setFormConfig({...formConfig, questions: newQs});
                                    }}
                                    className="text-xs outline-none w-20"
                                  />
                                  <button 
                                    onClick={() => {
                                      const newQs = [...formConfig.questions];
                                      newQs[idx].options = newQs[idx].options?.filter((_, i) => i !== optIdx);
                                      setFormConfig({...formConfig, questions: newQs});
                                    }}
                                    className="text-slate-300 hover:text-rose-500"
                                  >
                                    <X size={12} />
                                  </button>
                                </div>
                              ))}
                              <button 
                                onClick={() => {
                                  const newQs = [...formConfig.questions];
                                  newQs[idx].options = [...(newQs[idx].options || []), `Opsi ${newQs[idx].options?.length || 0 + 1}`];
                                  setFormConfig({...formConfig, questions: newQs});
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
                </div>
                  <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-end shrink-0">
                    <button 
                      onClick={() => setShowConfig(false)}
                      className="bg-slate-900 text-white px-6 py-2 rounded-full font-medium hover:bg-slate-800 transition-all"
                    >
                      Simpan Perubahan
                    </button>
                  </div>
                </>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function renderQuestionInput(
  question: Question, 
  answers: Record<string, any>, 
  onChange: (id: string, val: any) => void
) {
  const value = answers[question.id];

  switch (question.type) {
    case 'text':
      return (
        <textarea
          value={value || ''}
          onChange={(e) => onChange(question.id, e.target.value)}
          placeholder="Ketik jawaban Anda di sini..."
          className="w-full min-h-[150px] p-6 rounded-2xl bg-white border-none focus:ring-4 focus:ring-[#FFC000]/50 outline-none transition-all text-lg resize-none text-slate-900 placeholder:text-slate-400"
        />
      );

    case 'number':
      return (
        <input
          type="number"
          value={value || ''}
          onChange={(e) => onChange(question.id, e.target.value)}
          placeholder="Masukkan angka saja..."
          className="w-full p-6 rounded-2xl bg-white border-none focus:ring-4 focus:ring-[#FFC000]/50 outline-none transition-all text-lg text-slate-900 placeholder:text-slate-400"
        />
      );

    case 'radio':
      return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {question.options?.map((opt) => (
            <button
              key={opt}
              onClick={() => onChange(question.id, opt)}
              className={cn(
                "p-4 rounded-xl border text-left transition-all flex items-center justify-between group",
                value === opt 
                  ? "bg-[#FFC000] border-[#FFC000] text-[#16325B] font-bold" 
                  : "bg-white/10 border-white/10 text-white hover:bg-white/20"
              )}
            >
              <span className="font-medium">{opt}</span>
              <div className={cn(
                "w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all",
                value === opt ? "border-[#16325B] bg-[#16325B]" : "border-white/30 group-hover:border-white"
              )}>
                {value === opt && <div className="w-2 h-2 rounded-full bg-[#FFC000]" />}
              </div>
            </button>
          ))}
        </div>
      );

    case 'scale':
      return (
        <div className="flex flex-col items-center gap-8 py-8">
          <div className="flex gap-2 md:gap-4">
            {[1, 2, 3, 4, 5].map((num) => (
              <button
                key={num}
                onClick={() => onChange(question.id, num.toString())}
                className={cn(
                  "w-12 h-12 md:w-16 md:h-16 rounded-2xl border-2 font-bold text-xl transition-all flex items-center justify-center",
                  value === num.toString()
                    ? "bg-slate-900 border-slate-900 text-white scale-110 shadow-lg"
                    : "bg-white border-slate-100 text-slate-300 hover:border-slate-300 hover:text-slate-500"
                )}
              >
                {num}
              </button>
            ))}
          </div>
          <div className="flex justify-between w-full max-w-xs text-xs font-bold uppercase tracking-widest text-slate-400">
            <span>Sangat Tidak Puas</span>
            <span>Sangat Puas</span>
          </div>
        </div>
      );

    case 'select':
      return (
        <div className="relative">
          <select
            value={value || ''}
            onChange={(e) => onChange(question.id, e.target.value)}
            className="w-full p-4 pr-12 rounded-xl border-none bg-white focus:ring-4 focus:ring-[#FFC000]/50 outline-none transition-all appearance-none text-slate-900 cursor-pointer"
          >
            <option value="" disabled>Pilih salah satu...</option>
            {question.options?.map((opt) => (
              <option key={opt} value={opt}>{opt}</option>
            ))}
          </select>
          <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-500">
            <ChevronDown size={20} />
          </div>
        </div>
      );

    default:
      return null;
  }
}
