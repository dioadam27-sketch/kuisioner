import React, { useEffect, useState } from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { Users, BookOpen, School, ArrowLeft, Loader2, AlertCircle, Maximize, Minimize } from 'lucide-react';

interface QuestionStat {
  question: string;
  stats: { answer: string; count: number }[];
}

interface StatsData {
  total: number;
  faculty: { answer: string; count: number }[];
  classes: { answer: string; count: number }[];
  questions: QuestionStat[];
  recent: {
    id: number;
    created_at: string;
    nama: string;
    nim: string;
    kelas: string;
    fakultas: string;
  }[];
}

interface DashboardProps {
  apiUrl: string;
  formId: string;
  googleSheetUrl?: string;
  onBack: () => void;
}

const COLORS = ['#16325B', '#FFC000', '#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d'];

export default function Dashboard({ apiUrl, formId, googleSheetUrl, onBack }: DashboardProps) {
  const [data, setData] = useState<StatsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);

  const toggleFullscreen = () => {
    if (!containerRef.current) return;

    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch(err => {
        console.error(`Error attempting to enable full-screen mode: ${err.message}`);
      });
    } else {
      document.exitFullscreen();
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);

      try {
        if (googleSheetUrl) {
          // Fetch from Google Sheet CSV
          const response = await fetch(googleSheetUrl);
          if (!response.ok) {
            if (response.status === 404) throw new Error('URL Spreadsheet tidak ditemukan. Pastikan link benar.');
            throw new Error('Gagal mengambil data. Pastikan Spreadsheet sudah di-"Publish to Web" sebagai CSV.');
          }
          const text = await response.text();
          
          // Robust CSV Parser (handles quotes and newlines inside quotes)
          const parseCSV = (str: string) => {
            const arr = [];
            let quote = false;
            let col = 0, row = 0;
            
            for (let c = 0; c < str.length; c++) {
              let cc = str[c], nc = str[c+1];
              arr[row] = arr[row] || [];
              arr[row][col] = arr[row][col] || '';
              
              if (cc == '"' && quote && nc == '"') { arr[row][col] += cc; ++c; continue; }
              if (cc == '"') { quote = !quote; continue; }
              if (cc == ',' && !quote) { ++col; continue; }
              if (cc == '\r' && nc == '\n' && !quote) { ++row; col = 0; ++c; continue; }
              if (cc == '\n' && !quote) { ++row; col = 0; continue; }
              if (cc == '\r' && !quote) { ++row; col = 0; continue; }
              
              arr[row][col] += cc;
            }
            return arr;
          };

          const rows = parseCSV(text);

          if (rows.length < 2) throw new Error('Data CSV kosong atau tidak valid (kurang dari 2 baris)');

          const headers = rows[0].map((h: string) => h?.trim().toLowerCase() || '');
          
          // Identify columns
          const timeIdx = headers.findIndex((h: string) => h.includes('timestamp') || h.includes('waktu'));
          const nameIdx = headers.findIndex((h: string) => h.includes('nama'));
          const nimIdx = headers.findIndex((h: string) => h.includes('nim'));
          const classIdx = headers.findIndex((h: string) => h.includes('kelas') || h.includes('pdb'));
          const facultyIdx = headers.findIndex((h: string) => h.includes('fakultas') || h.includes('prodi') || h.includes('jurusan'));

          if (classIdx === -1 || facultyIdx === -1) {
             throw new Error('Kolom "Kelas" atau "Fakultas" tidak ditemukan. Pastikan baris pertama CSV adalah header.');
          }

          const validRows = rows.slice(1).filter((r: any[]) => r.length > 1 && r[classIdx] && r[facultyIdx]);
          
          // Process Data
          const facultyCounts: Record<string, number> = {};
          const classCounts: Record<string, number> = {};
          const questionCounts: Record<number, Record<string, number>> = {};
          const recentData = [];

          // Identify which columns are questions (not metadata)
          const metadataIndices = [timeIdx, nameIdx, nimIdx, classIdx, facultyIdx];
          const questionIndices = headers
            .map((_, i) => i)
            .filter(i => !metadataIndices.includes(i) && headers[i].length > 0);

          for (const row of validRows) {
            const faculty = row[facultyIdx]?.trim();
            const kelas = row[classIdx]?.trim();
            
            if (faculty) facultyCounts[faculty] = (facultyCounts[faculty] || 0) + 1;
            if (kelas) classCounts[kelas] = (classCounts[kelas] || 0) + 1;

            // Process questions
            for (const qIdx of questionIndices) {
              const answer = row[qIdx]?.trim();
              if (answer) {
                if (!questionCounts[qIdx]) questionCounts[qIdx] = {};
                questionCounts[qIdx][answer] = (questionCounts[qIdx][answer] || 0) + 1;
              }
            }

            // Add to recent
            recentData.push({
              id: Math.random(),
              created_at: row[timeIdx] || '-',
              nama: row[nameIdx] || '-',
              nim: row[nimIdx] || '-',
              kelas: kelas || '-',
              fakultas: faculty || '-'
            });
          }

          // Format for Chart
          const facultyStats = Object.entries(facultyCounts)
            .map(([answer, count]) => ({ answer, count }))
            .sort((a, b) => b.count - a.count);

          const classStats = Object.entries(classCounts)
            .map(([answer, count]) => ({ answer, count }))
            .sort((a, b) => b.count - a.count);

          const questionStats: QuestionStat[] = questionIndices.map(qIdx => {
            const counts = questionCounts[qIdx] || {};
            let stats = Object.entries(counts)
              .map(([answer, count]) => ({ answer, count }));

            // Heuristic to detect 1-5 scale: all existing answers are integers 1-5
            const numericAnswers = stats.map(s => parseFloat(s.answer)).filter(n => !isNaN(n));
            const isLikertScale = numericAnswers.length > 0 && 
                                numericAnswers.every(n => n >= 1 && n <= 5 && Number.isInteger(n)) &&
                                stats.length <= 5;

            if (isLikertScale) {
              // Ensure all values 1 through 5 are represented
              const fullStats = [];
              for (let i = 1; i <= 5; i++) {
                const valStr = i.toString();
                const existing = stats.find(s => s.answer === valStr);
                fullStats.push({
                  answer: valStr,
                  count: existing ? existing.count : 0
                });
              }
              stats = fullStats;
            } else {
              // Regular sorting
              stats.sort((a, b) => {
                const aNum = parseFloat(a.answer);
                const bNum = parseFloat(b.answer);
                if (!isNaN(aNum) && !isNaN(bNum)) return aNum - bNum;
                return a.answer.localeCompare(b.answer);
              });
            }

            return {
              question: rows[0][qIdx],
              stats
            };
          });

          // Sort recent by date desc
          const recentSorted = recentData.reverse().slice(0, 50);

          setData({
            total: validRows.length,
            faculty: facultyStats,
            classes: classStats,
            questions: questionStats,
            recent: recentSorted
          });

        } else if (apiUrl) {
          // Fallback to Custom API
          const url = new URL(apiUrl);
          url.searchParams.append('action', 'get_stats');
          url.searchParams.append('api_key', '112233');
          url.searchParams.append('form_id', formId);

          const response = await fetch(url.toString());
          const result = await response.json();

          if (result.status === 'success') {
            setData(result.data);
          } else {
            throw new Error(result.message || 'Gagal memuat data dari API');
          }
        } else {
           // No source provided
           throw new Error('URL Google Sheet atau API belum dikonfigurasi.');
        }
      } catch (err: any) {
        console.error('Fetch stats error:', err);
        // Mock data for preview if API fails (since we can't connect to real DB in preview)
        if (process.env.NODE_ENV === 'development' && !googleSheetUrl && !apiUrl) {
            setData({
                total: 1250,
                faculty: [
                    { answer: 'Kedokteran', count: 150 },
                    { answer: 'Ekonomi dan Bisnis', count: 200 },
                    { answer: 'Sains dan Teknologi', count: 180 },
                    { answer: 'Hukum', count: 120 },
                    { answer: 'Psikologi', count: 90 },
                    { answer: 'Vokasi', count: 300 },
                ],
                classes: [
                    { answer: 'PDB01', count: 45 },
                    { answer: 'PDB02', count: 42 },
                    { answer: 'PDB03', count: 48 },
                    { answer: 'PDB04', count: 40 },
                    { answer: 'PDB05', count: 44 },
                ],
                recent: [
                    { id: 1, created_at: '2024-02-27 10:00:00', nama: 'Budi Santoso', nim: '040905045', kelas: 'PDB01', fakultas: 'Sains dan Teknologi' },
                    { id: 2, created_at: '2024-02-27 10:05:00', nama: 'Siti Aminah', nim: '040905046', kelas: 'PDB02', fakultas: 'Kedokteran' },
                    { id: 3, created_at: '2024-02-27 10:10:00', nama: 'Ahmad Dani', nim: '040905047', kelas: 'PDB03', fakultas: 'Ekonomi dan Bisnis' },
                ],
                questions: [
                  {
                    question: 'Dosen memberikan umpan balik (feedback) terhadap tugas atau ujian.',
                    stats: [
                      { answer: '1', count: 0 },
                      { answer: '2', count: 0 },
                      { answer: '3', count: 0 },
                      { answer: '4', count: 1 },
                      { answer: '5', count: 0 },
                    ]
                  }
                ]
            });
        } else {
            setError(err.message);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [apiUrl, formId, googleSheetUrl]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 space-y-4">
        <Loader2 className="animate-spin text-[#16325B]" size={40} />
        <p className="text-slate-500">Memuat data statistik...</p>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="text-center p-8 bg-rose-50 rounded-2xl border border-rose-100">
        <AlertCircle className="mx-auto text-rose-500 mb-2" size={32} />
        <p className="text-rose-600 font-medium mb-2">Gagal memuat data</p>
        <p className="text-sm text-rose-500 mb-4">{error}</p>
        <button onClick={onBack} className="text-slate-600 hover:text-slate-900 underline text-sm">
          Kembali
        </button>
      </div>
    );
  }

  return (
    <div 
      ref={containerRef}
      className={`space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 ${isFullscreen ? 'bg-slate-50 p-8 overflow-y-auto h-screen' : ''}`}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button 
            onClick={onBack}
            className="flex items-center gap-2 text-slate-500 hover:text-[#16325B] transition-colors"
          >
            <ArrowLeft size={20} />
            <span className="font-medium">Kembali ke Menu</span>
          </button>
          <h2 className="text-2xl font-bold text-[#16325B]">Dashboard Statistik</h2>
        </div>
        <button 
          onClick={toggleFullscreen}
          className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-[#16325B] transition-all shadow-sm flex items-center gap-2 text-sm font-medium"
          title={isFullscreen ? "Keluar Fullscreen" : "Tampilkan Fullscreen"}
        >
          {isFullscreen ? (
            <>
              <Minimize size={18} />
              <span>Keluar Fullscreen</span>
            </>
          ) : (
            <>
              <Maximize size={18} />
              <span>Fullscreen</span>
            </>
          )}
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4">
          <div className="w-12 h-12 bg-blue-50 text-[#16325B] rounded-xl flex items-center justify-center">
            <Users size={24} />
          </div>
          <div>
            <p className="text-sm text-slate-500 font-medium uppercase tracking-wider">Total Responden</p>
            <p className="text-3xl font-bold text-slate-900">{data?.total}</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4">
          <div className="w-12 h-12 bg-yellow-50 text-[#FFC000] rounded-xl flex items-center justify-center">
            <School size={24} />
          </div>
          <div>
            <p className="text-sm text-slate-500 font-medium uppercase tracking-wider">Fakultas Terbanyak</p>
            <p className="text-lg font-bold text-slate-900 truncate max-w-[150px]" title={data?.faculty[0]?.answer}>
              {data?.faculty[0]?.answer || '-'}
            </p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4">
          <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center">
            <BookOpen size={24} />
          </div>
          <div>
            <p className="text-sm text-slate-500 font-medium uppercase tracking-wider">Kelas Terpadat</p>
            <p className="text-lg font-bold text-slate-900">
                {data?.classes[0]?.answer || '-'}
            </p>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Faculty Chart */}
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
          <h3 className="text-lg font-bold text-[#16325B] mb-6">Sebaran per Fakultas</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.faculty.slice(0, 8)} layout="vertical" margin={{ left: 40 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" />
                <YAxis dataKey="answer" type="category" width={100} tick={{fontSize: 10}} />
                <Tooltip />
                <Bar dataKey="count" fill="#16325B" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Class Chart */}
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
          <h3 className="text-lg font-bold text-[#16325B] mb-6">Top 5 Kelas PDB</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data?.classes.slice(0, 5)}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="count"
                  nameKey="answer"
                >
                  {data?.classes.slice(0, 5).map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Question Statistics */}
      {data?.questions && data.questions.length > 0 && (
        <div className="space-y-6">
          <h3 className="text-xl font-bold text-[#16325B] px-2">Statistik per Pertanyaan</h3>
          <div className="grid grid-cols-1 gap-8">
            {data.questions.map((q, idx) => (
              <div key={idx} className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100">
                <h4 className="text-md font-semibold text-slate-800 mb-6 leading-relaxed">
                  {q.question}
                </h4>
                <div className="h-[250px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={q.stats} margin={{ top: 20, right: 30, left: 0, bottom: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis 
                        dataKey="answer" 
                        tick={{ fill: '#64748b', fontSize: 12 }}
                        axisLine={{ stroke: '#e2e8f0' }}
                        tickLine={false}
                      />
                      <YAxis 
                        tick={{ fill: '#64748b', fontSize: 12 }}
                        axisLine={{ stroke: '#e2e8f0' }}
                        tickLine={false}
                        allowDecimals={false}
                      />
                      <Tooltip 
                        cursor={{ fill: '#f8fafc' }}
                        contentStyle={{ 
                          borderRadius: '12px', 
                          border: 'none', 
                          boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' 
                        }}
                      />
                      <Bar 
                        dataKey="count" 
                        fill="#6366f1" 
                        radius={[6, 6, 0, 0]} 
                        barSize={Math.min(60, 400 / q.stats.length)}
                        label={{ 
                          position: 'top', 
                          fill: '#4f46e5', 
                          fontSize: 11, 
                          fontWeight: 700,
                          offset: 8,
                          formatter: (val: number) => {
                            const total = q.stats.reduce((acc, curr) => acc + curr.count, 0);
                            const percent = total > 0 ? Math.round((val / total) * 100) : 0;
                            return `${val} (${percent}%)`;
                          }
                        }}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent Data Table */}
      <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="p-6 border-b border-slate-100">
          <h3 className="text-lg font-bold text-[#16325B]">Data Masuk Terbaru</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500 font-medium uppercase tracking-wider">
              <tr>
                <th className="px-6 py-4">Waktu</th>
                <th className="px-6 py-4">NIM</th>
                <th className="px-6 py-4">Nama</th>
                <th className="px-6 py-4">Kelas</th>
                <th className="px-6 py-4">Fakultas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data?.recent.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-6 py-4 text-slate-500">{row.created_at}</td>
                  <td className="px-6 py-4 font-mono text-[#16325B] font-medium">{row.nim}</td>
                  <td className="px-6 py-4 text-slate-900 font-medium">{row.nama}</td>
                  <td className="px-6 py-4">
                    <span className="bg-blue-50 text-blue-700 px-2 py-1 rounded-md text-xs font-bold">
                      {row.kelas}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-slate-600">{row.fakultas}</td>
                </tr>
              ))}
              {(!data?.recent || data.recent.length === 0) && (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-slate-400 italic">
                    Belum ada data yang masuk.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}