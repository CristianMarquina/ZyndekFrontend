import { useState, useEffect, useCallback, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  FlaskConical, Send, Radar, Eye, BookOpen, History,
  AlertCircle, CheckCircle2, Loader2,
  Info, Zap, Clock, XCircle, Cpu, ArrowRight, AlertTriangle,
  WifiOff, Download,
  Gauge, HardDrive, Activity, Droplets, Shield, Menu,
  HelpCircle, Hourglass, Terminal, Sparkles, FileDown,
  CircleDot, Beaker, RotateCw, LogOut, PanelLeftClose, PanelLeft,
  GitCompareArrows, ArrowLeftRight
} from 'lucide-react';
import AiChat from '../components/AiChat';
import {
  submitJob, getProteins, getJobStatus,
  getJobOutputs, getJobAccounting, checkHealth, getProteinDetail, getJobs
} from '../api/client';
import {
  validateFasta, addToHistory, updateHistoryStatus, getHistory,
  getCategoryIcon, getCategoryLabel, getPlddtColor
} from '../utils';
import type {
  JobSubmitRequest, HistoryEntry, JobOutputsResponse,
  JobAccountingResponse
} from '../types';
import MolViewer from '../components/viewer/MolViewer';
import PlddtChart from '../components/charts/PlddtChart';
import PaeHeatmap from '../components/charts/PaeHeatmap';

import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Progress } from '../components/ui/progress';
import { TooltipProvider, Tooltip, TooltipTrigger, TooltipContent } from '../components/ui/tooltip';

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
//  TYPES
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
type Section = 'ingesta' | 'radar' | 'visor' | 'catalog' | 'history' | 'comparar';

interface ViewingJob {
  jobId: string;
  outputs: JobOutputsResponse | null;
  accounting: JobAccountingResponse | null;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
//  EDUCATIONAL TOOLTIP
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
function SciTooltip({ term, children }: { term: string; children: React.ReactNode }) {
  const glossary: Record<string, string> = {
    'FASTA': 'Formato estándar para representar secuencias de proteínas. La primera línea (>) es la cabecera con metadatos, seguida de la cadena de aminoácidos.',
    'pLDDT': 'predicted Local Distance Difference Test — métrica de confianza (0-100) que indica cuán fiable es cada posición de la estructura predicha. Azul = alta confianza.',
    'PAE': 'Predicted Aligned Error — mapa de calor que muestra el error esperado entre pares de residuos. Bloques azules indican dominios bien definidos.',
    'AlphaFold2': 'Red neuronal de DeepMind que predice la estructura 3D de proteínas a partir de su secuencia de aminoácidos con precisión atómica.',
    'Slurm': 'Gestor de colas del supercomputador CESGA FinisTerrae III. Asigna GPU, memoria y CPUs a tu trabajo.',
    'PDB': 'Protein Data Bank — formato de archivo que contiene las coordenadas atómicas 3D de la estructura predicha.',
    'mmCIF': 'Formato alternativo al PDB, más moderno y con soporte para estructuras complejas de gran tamaño.',
    'GPU A100': 'Acelerador NVIDIA para cálculo científico. El modelo AlphaFold2 requiere GPU para el plegado de proteínas.',
    'HPC': 'High Performance Computing — recursos del supercomputador (CPU-hours, GPU-hours, memoria) consumidos por tu predicción.',
    'MSA': 'Multiple Sequence Alignment — búsqueda de proteínas homólogas que ayuda a AlphaFold2 a entender la evolución de la secuencia.',
  };
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="inline-flex items-center gap-0.5 cursor-help border-b border-dashed border-gray-300">
          {children}
          <HelpCircle className="w-3 h-3 text-gray-400" />
        </span>
      </TooltipTrigger>
      <TooltipContent side="top">
        <p className="font-semibold text-secondary mb-1">{term}</p>
        <p>{glossary[term] || term}</p>
      </TooltipContent>
    </Tooltip>
  );
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
//  MAIN DASHBOARD
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
interface DashboardProps {
  user: { name: string; email: string };
  onLogout: () => void;
}

export default function FullDashboard({ user, onLogout }: DashboardProps) {
  const queryClient = useQueryClient();
  const [section, setSection] = useState<Section>(() => {
    const saved = localStorage.getItem('localfold_section');
    return (saved && ['ingesta', 'radar', 'visor', 'catalog', 'history', 'comparar'].includes(saved)) ? saved as Section : 'ingesta';
  });
  const [sidebarOpen, setSidebarOpen] = useState(() => {
    const saved = localStorage.getItem('localfold_sidebar');
    return saved !== null ? saved === 'true' : true;
  });
  const [mobileSidebar, setMobileSidebar] = useState(false);

  const [fastaInput, setFastaInput] = useState('');
  const [filename, setFilename] = useState('proteina.fasta');
  const [preset, setPreset] = useState<'fast' | 'standard' | 'precision'>(() => {
    const saved = localStorage.getItem('localfold_preset');
    return (saved && ['fast', 'standard', 'precision'].includes(saved)) ? saved as 'fast' | 'standard' | 'precision' : 'standard';
  });

  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [historyEntries, setHistoryEntries] = useState<HistoryEntry[]>(getHistory());
  const [viewingJob, setViewingJob] = useState<ViewingJob | null>(null);
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogCategory, setCatalogCategory] = useState('all');

  // Persist user preferences to localStorage
  useEffect(() => { localStorage.setItem('localfold_section', section); }, [section]);
  useEffect(() => { localStorage.setItem('localfold_sidebar', String(sidebarOpen)); }, [sidebarOpen]);
  useEffect(() => { localStorage.setItem('localfold_preset', preset); }, [preset]);

  const healthQuery = useQuery({
    queryKey: ['health'],
    queryFn: checkHealth,
    retry: 3,
    retryDelay: 5000,
  });

  // Cargar jobs de Firestore y combinar con localStorage
  const firestoreJobsQuery = useQuery({
    queryKey: ['firestore-jobs'],
    queryFn: getJobs,
    refetchInterval: 10000,
  });

  const refreshHistory = useCallback(() => {
    const local = getHistory();
    setHistoryEntries(local);
    firestoreJobsQuery.refetch();
  }, []);

  // Combinar: Firestore tiene prioridad, localStorage solo si no hay datos remotos
  const mergedEntries = useMemo(() => {
    const remote = (firestoreJobsQuery.data || []) as HistoryEntry[];
    // Si hay datos de Firestore, usar solo esos
    if (remote.length > 0) return remote.sort((a, b) =>
      new Date(b.submitted_at).getTime() - new Date(a.submitted_at).getTime()
    );
    // Fallback: localStorage
    return historyEntries.sort((a, b) =>
      new Date(b.submitted_at).getTime() - new Date(a.submitted_at).getTime()
    );
  }, [historyEntries, firestoreJobsQuery.data]);

  const activeJobs = mergedEntries.filter(h => h.status === 'PENDING' || h.status === 'RUNNING');

  const navItems = [
    { key: 'ingesta' as Section, label: 'Ingesta', icon: Send, desc: 'Nueva predicción' },
    { key: 'radar' as Section, label: 'Radar', icon: Radar, desc: 'Monitor de jobs' },
    { key: 'visor' as Section, label: 'Visor', icon: Eye, desc: 'Resultados 3D' },
    { key: 'comparar' as Section, label: 'Comparar', icon: GitCompareArrows, desc: 'Lado a lado' },
    { key: 'catalog' as Section, label: 'Catálogo', icon: BookOpen, desc: '22 proteínas' },
    { key: 'history' as Section, label: 'Historial', icon: History, desc: 'Actividad' },
  ];

  const openInVisor = async (jobId: string) => {
    setViewingJob({ jobId, outputs: null, accounting: null });
    setSection('visor');
    try {
      const [outputs, accounting] = await Promise.all([
        queryClient.fetchQuery({ queryKey: ['job-outputs', jobId], queryFn: () => getJobOutputs(jobId) }),
        queryClient.fetchQuery({ queryKey: ['job-accounting', jobId], queryFn: () => getJobAccounting(jobId) }),
      ]);
      setViewingJob({ jobId, outputs, accounting });
      if (outputs.protein_metadata) {
        updateHistoryStatus(jobId, 'COMPLETED', outputs.protein_metadata.protein_name);
        refreshHistory();
      }
    } catch (err) {
      console.error('Error loading results:', err);
    }
  };

  return (
    <TooltipProvider delayDuration={200}>
      <div className="h-screen flex bg-gray-50/50 overflow-hidden">
        {mobileSidebar && <div className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40 lg:hidden" onClick={() => setMobileSidebar(false)} />}

        {/* SIDEBAR */}
        <aside className={`
          ${mobileSidebar ? 'translate-x-0' : '-translate-x-full'}
          lg:translate-x-0 fixed lg:static z-50 h-full
          ${sidebarOpen ? 'w-52' : 'w-16'}
          bg-white border-r border-gray-200/80 flex flex-col transition-all duration-300 ease-in-out shadow-sm
        `}>
          <div className={`p-3 border-b border-gray-100 flex items-center ${sidebarOpen ? 'gap-2.5 px-4' : 'justify-center'}`}>
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center shadow-md shadow-blue-600/25 shrink-0">
              <FlaskConical className="w-4 h-4 text-white" />
            </div>
            {sidebarOpen && (
              <div className="overflow-hidden">
                <span className="text-sm font-bold text-secondary whitespace-nowrap tracking-tight">
                  Local<span className="text-primary">Fold</span>
                </span>
                <p className="text-[9px] text-gray-400 -mt-0.5 tracking-wide">CESGA · FINIS TERRAE III</p>
              </div>
            )}
          </div>

          <nav className="flex-1 py-2 px-2 space-y-0.5 overflow-auto">
            {sidebarOpen && <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-wider px-2 mb-1.5">Navegación</p>}
            {navItems.map((item) => {
              const isActive = section === item.key;
              const hasAlert = item.key === 'radar' && activeJobs.length > 0;
              return (
                <Tooltip key={item.key}>
                  <TooltipTrigger asChild>
                    <button
                      onClick={() => { setSection(item.key); setMobileSidebar(false); }}
                      className={`w-full flex items-center ${sidebarOpen ? 'gap-2.5 px-3' : 'justify-center px-0'} py-2 rounded-lg text-sm transition-all relative group ${
                        isActive
                          ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-600/20'
                          : 'text-gray-500 hover:bg-gray-50 hover:text-secondary'
                      }`}
                    >
                      <item.icon className={`w-[17px] h-[17px] shrink-0 ${isActive ? '' : 'group-hover:text-blue-600'}`} />
                      {sidebarOpen && (
                        <div className="overflow-hidden text-left">
                          <span className="font-medium block leading-tight text-[13px]">{item.label}</span>
                          {!isActive && <p className="text-[9px] opacity-50 leading-tight">{item.desc}</p>}
                        </div>
                      )}
                      {hasAlert && (
                        <span className={`absolute ${sidebarOpen ? 'right-2' : '-top-0.5 -right-0.5'} min-w-[16px] h-[16px] rounded-full bg-amber-500 text-white text-[9px] flex items-center justify-center font-bold shadow-sm`}>
                          {activeJobs.length}
                        </span>
                      )}
                    </button>
                  </TooltipTrigger>
                  {!sidebarOpen && <TooltipContent side="right">{item.label}</TooltipContent>}
                </Tooltip>
              );
            })}
          </nav>

          <div className="px-2 pb-2 border-t border-gray-100 pt-2 space-y-1.5">
            {sidebarOpen && (
              <div className="px-2 py-1.5">
                <div className="flex items-center gap-2 text-[10px]">
                  {healthQuery.isSuccess ? (
                    <span className="flex items-center gap-1.5 text-green-600">
                      <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                      API Online
                    </span>
                  ) : healthQuery.isLoading ? (
                    <span className="flex items-center gap-1.5 text-amber-600">
                      <Loader2 className="w-2.5 h-2.5 animate-spin" />
                      Conectando...
                    </span>
                  ) : (
                    <span className="flex items-center gap-1.5 text-red-500">
                      <WifiOff className="w-2.5 h-2.5" />
                      Desconectado
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* User info + logout */}
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  onClick={onLogout}
                  className={`w-full flex items-center ${sidebarOpen ? 'gap-2.5 px-2' : 'justify-center'} py-2 rounded-lg text-gray-500 hover:bg-red-50 hover:text-red-600 transition-all text-xs group`}
                >
                  <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-100 to-indigo-100 flex items-center justify-center shrink-0 text-[10px] font-bold text-blue-600 group-hover:from-red-100 group-hover:to-red-100 group-hover:text-red-600 transition-all">
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                  {sidebarOpen && (
                    <div className="flex-1 text-left overflow-hidden">
                      <p className="text-[11px] font-medium text-secondary truncate group-hover:text-red-600">{user.name}</p>
                      <p className="text-[9px] text-gray-400 truncate">{user.email}</p>
                    </div>
                  )}
                  {sidebarOpen && <LogOut className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />}
                </button>
              </TooltipTrigger>
              {!sidebarOpen && <TooltipContent side="right">Cerrar sesión</TooltipContent>}
            </Tooltip>

            {/* Collapse toggle */}
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="w-full flex items-center justify-center gap-1.5 px-2 py-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-50 text-[10px] transition-colors hidden lg:flex"
            >
              {sidebarOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeft className="w-4 h-4" />}
              {sidebarOpen && 'Minimizar'}
            </button>
          </div>
        </aside>

        {/* MAIN */}
        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-12 bg-white/80 backdrop-blur-sm border-b border-gray-200/60 flex items-center px-5 gap-3 shrink-0 sticky top-0 z-10">
            <button className="lg:hidden text-gray-500 hover:text-gray-700" onClick={() => setMobileSidebar(true)}>
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2">
              {(() => { const Icon = navItems.find(n => n.key === section)!.icon; return <Icon className="w-4 h-4 text-blue-600" />; })()}
              <span className="text-sm font-semibold text-secondary">{navItems.find(n => n.key === section)?.label}</span>
              <Badge variant="muted" className="hidden sm:inline-flex text-[10px]">{navItems.find(n => n.key === section)?.desc}</Badge>
            </div>

            <div className="flex-1" />

            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full bg-gray-50 border border-gray-100">
              {healthQuery.isSuccess ? (
                <>
                  <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                  <span className="text-[10px] text-green-700 font-medium">CESGA Online</span>
                </>
              ) : healthQuery.isLoading ? (
                <>
                  <Loader2 className="w-2.5 h-2.5 animate-spin text-amber-500" />
                  <span className="text-[10px] text-amber-600 font-medium">Conectando...</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-2.5 h-2.5 text-red-500" />
                  <span className="text-[10px] text-red-600 font-medium">Offline</span>
                </>
              )}
            </div>

            {activeJobs.length > 0 && (
              <Button variant="outline" size="sm" onClick={() => setSection('radar')} className="gap-1.5 h-8 text-xs">
                <Loader2 className="w-3 h-3 animate-spin text-blue-600" />
                {activeJobs.length} activo{activeJobs.length > 1 ? 's' : ''}
              </Button>
            )}
          </header>

          <main className="flex-1 overflow-auto">
            {section === 'ingesta' && (
              <IngestaSection
                fastaInput={fastaInput} setFastaInput={setFastaInput}
                filename={filename} setFilename={setFilename}
                preset={preset} setPreset={setPreset}
                onSubmitted={refreshHistory}
                goToRadar={() => setSection('radar')}
              />
            )}
            {section === 'radar' && (
              <RadarSection
                historyEntries={mergedEntries}
                refreshHistory={refreshHistory}
                selectedJobId={selectedJobId}
                setSelectedJobId={setSelectedJobId}
                openInVisor={openInVisor}
              />
            )}
            {section === 'visor' && (
              <VisorSection
                viewingJob={viewingJob}
                historyEntries={mergedEntries}
                openInVisor={openInVisor}
              />
            )}
            {section === 'comparar' && (
              <CompararSection
                historyEntries={mergedEntries}
              />
            )}
            {section === 'catalog' && (
              <CatalogSection
                search={catalogSearch} setSearch={setCatalogSearch}
                category={catalogCategory} setCategory={setCatalogCategory}
                onSelectProtein={(fasta: string, name: string) => {
                  setFastaInput(fasta);
                  setFilename(`${name.toLowerCase().replace(/\s+/g, '_')}.fasta`);
                  setSection('ingesta');
                }}
              />
            )}
            {section === 'history' && (
              <HistorySection
                entries={mergedEntries}
                openInVisor={openInVisor}
                goToRadar={(jobId: string) => { setSelectedJobId(jobId); setSection('radar'); }}
              />
            )}
          </main>
        </div>

        {/* AI Chat floating */}
        <AiChat />
      </div>
    </TooltipProvider>
  );
}


// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
//  SECTION: INGESTA
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
function IngestaSection({ fastaInput, setFastaInput, filename, setFilename, preset, setPreset, onSubmitted, goToRadar }: any) {
  const [showHowItWorks, setShowHowItWorks] = useState(false);
  const [showCatalog, setShowCatalog] = useState(false);
  const [catalogSearch, setCatalogSearch] = useState('');
  const validation = fastaInput.trim() ? validateFasta(fastaInput) : null;

  const catalogQuery = useQuery({
    queryKey: ['catalog-proteins', catalogSearch],
    queryFn: () => getProteins(catalogSearch ? { search: catalogSearch } : undefined),
    enabled: showCatalog,
  });

  const presets = {
    fast:      { label: 'Vista rápida', desc: 'Resultado en minutos — menor precisión', icon: Zap,      gpus: 1, cpus: 4,  memory_gb: 16, max_runtime_seconds: 1800,  color: 'amber' },
    standard:  { label: 'Estándar',     desc: 'Balance entre velocidad y calidad',     icon: Beaker,   gpus: 1, cpus: 8,  memory_gb: 32, max_runtime_seconds: 3600,  color: 'primary' },
    precision: { label: 'Alta precisión', desc: 'Máxima calidad — más tiempo de cómputo', icon: Sparkles, gpus: 2, cpus: 16, memory_gb: 64, max_runtime_seconds: 7200, color: 'purple' },
  };
  const currentPreset = presets[preset as keyof typeof presets];

  const submitMutation = useMutation({
    mutationFn: (data: JobSubmitRequest) => submitJob(data),
    onSuccess: (data) => {
      addToHistory({
        job_id: data.job_id,
        fasta_filename: autoFilename,
        submitted_at: new Date().toISOString(),
        status: 'PENDING',
      });
      onSubmitted();
      setFastaInput('');
    },
  });

  // Auto-generate filename from FASTA header
  const autoFilename = (() => {
    const header = fastaInput.trim().split('\n')[0];
    if (header?.startsWith('>')) {
      const name = header.slice(1).split(/\s/)[0].replace(/[^a-zA-Z0-9_.-]/g, '_');
      return name ? `${name}.fasta` : 'proteina.fasta';
    }
    return filename || 'proteina.fasta';
  })();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validation?.valid) return;
    submitMutation.mutate({
      fasta_sequence: fastaInput.trim(),
      fasta_filename: autoFilename,
      gpus: currentPreset.gpus, cpus: currentPreset.cpus,
      memory_gb: currentPreset.memory_gb, max_runtime_seconds: currentPreset.max_runtime_seconds,
    });
  };

  const seqLen = fastaInput.trim() ? fastaInput.split('\n').slice(1).join('').replace(/\s/g, '').length : 0;

  return (
    <div className="p-6 animate-slide-up">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold text-secondary">Nueva predicción de estructura</h2>
          <p className="text-sm text-gray-500 mt-1">
            Introduce una secuencia <SciTooltip term="FASTA">FASTA</SciTooltip> para predecir su estructura 3D con <SciTooltip term="AlphaFold2">AlphaFold2</SciTooltip>
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowHowItWorks(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-primary bg-primary/10 rounded-lg hover:bg-primary/20 transition-colors shrink-0"
        >
          <HelpCircle className="w-3.5 h-3.5" />
          Cómo funciona
        </button>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <Beaker className="w-4 h-4 text-primary" />
                    Secuencia FASTA
                  </CardTitle>
                  {validation && (
                    <Badge variant={validation.valid ? 'success' : 'danger'}>
                      {validation.valid ? <><CheckCircle2 className="w-3 h-3 mr-1" /> Válida · {seqLen} aa</> : <><AlertCircle className="w-3 h-3 mr-1" /> {validation.error}</>}
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <textarea
                  value={fastaInput}
                  onChange={(e) => setFastaInput(e.target.value)}
                  placeholder={">sp|P0CG47|UBQ_HUMAN Ubiquitin OS=Homo sapiens\nMQIFVKTLTGKTITLEVEPSDTIENVKAKIQDKEGIPPDQQRLIF..."}
                  className="w-full h-44 px-4 py-3 border border-gray-200 rounded-lg font-mono text-sm resize-y focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary bg-gray-50/50 placeholder:text-gray-300"
                  spellCheck={false}
                />
                <div className="mt-3 pt-3 border-t border-gray-100">
                  <Button type="button" variant="secondary" size="sm" onClick={() => setShowCatalog(true)} className="text-xs h-7 gap-1.5">
                    <BookOpen className="w-3 h-3" /> Buscar en catálogo
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Button type="submit" disabled={!validation?.valid || submitMutation.isPending} className="w-full h-12 text-base shadow-lg shadow-primary/20">
              {submitMutation.isPending
                ? <><Loader2 className="w-5 h-5 animate-spin" /> Enviando al supercomputador...</>
                : <><Send className="w-5 h-5" /> Predecir estructura 3D</>}
            </Button>

            {submitMutation.isError && (
              <Card className="border-red-200 bg-red-50">
                <CardContent className="p-4 flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-red-700">Error al enviar</p>
                    <p className="text-xs text-red-600 mt-0.5">{(submitMutation.error as Error).message}</p>
                    <p className="text-[11px] text-red-400 mt-1.5">El servidor puede tardar ~30s en despertar (cold-start). Inténtalo de nuevo.</p>
                  </div>
                </CardContent>
              </Card>
            )}

            {submitMutation.isSuccess && (
              <Card className="border-green-200 bg-green-50">
                <CardContent className="p-4 flex items-center justify-between">
                  <span className="flex items-center gap-2 text-sm text-green-700 font-medium">
                    <CheckCircle2 className="w-4.5 h-4.5" /> Trabajo enviado al CESGA
                  </span>
                  <Button variant="success" size="sm" onClick={goToRadar}>
                    Ir al Radar <ArrowRight className="w-3 h-3" />
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Lateral — Modo de predicción */}
          <div className="space-y-3">
            <div>
              <h3 className="text-sm font-semibold text-secondary flex items-center gap-2">
                <Gauge className="w-4 h-4 text-primary" />
                Modo de predicción
              </h3>
              <p className="text-[11px] text-gray-400 mt-0.5">Elige la calidad según tus necesidades</p>
            </div>

            {(Object.entries(presets) as [string, typeof presets.fast][]).map(([key, p]) => {
              const isSelected = preset === key;
              const PresetIcon = p.icon;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setPreset(key as any)}
                  className={`w-full relative p-3.5 rounded-xl border-2 text-left transition-all ${
                    isSelected
                      ? 'border-primary bg-primary/5 shadow-md shadow-primary/10'
                      : 'border-gray-200 bg-white hover:border-gray-300 hover:shadow-sm'
                  }`}
                >
                  {isSelected && (
                    <span className="absolute top-2.5 right-2.5">
                      <CheckCircle2 className="w-4 h-4 text-primary" />
                    </span>
                  )}
                  <div className="flex items-center gap-2.5">
                    <PresetIcon className={`w-5 h-5 shrink-0 ${isSelected ? 'text-primary' : 'text-gray-400'}`} />
                    <div>
                      <p className={`text-sm font-semibold ${isSelected ? 'text-primary' : 'text-secondary'}`}>{p.label}</p>
                      <p className="text-[11px] text-gray-400 leading-snug">{p.desc}</p>
                    </div>
                  </div>
                  <div className="mt-2 pt-2 border-t border-gray-100 flex gap-3 text-[10px] text-gray-400">
                    <span><span className="font-medium text-gray-500">{p.gpus}</span> GPU · <span className="font-medium text-gray-500">{p.cpus}</span> CPUs</span>
                    <span><span className="font-medium text-gray-500">{p.memory_gb}</span> GB · <span className="font-medium text-gray-500">{Math.round(p.max_runtime_seconds / 60)}</span> min máx</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </form>

      {/* Modal — Cómo funciona */}
      {showHowItWorks && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowHowItWorks(false)} />
          <div className="relative bg-white rounded-2xl shadow-xl max-w-lg w-full p-6 max-h-[85vh] overflow-y-auto">
            <button onClick={() => setShowHowItWorks(false)} className="absolute top-4 right-4 p-1 text-gray-400 hover:text-gray-600 transition-colors">
              <XCircle className="w-5 h-5" />
            </button>

            <h2 className="text-lg font-bold text-secondary mb-4">¿Cómo funciona?</h2>

            <ol className="text-sm text-gray-600 space-y-4">
              {[
                { title: 'Introduce tu secuencia', desc: 'Pega una secuencia en formato FASTA con el encabezado (>) y la secuencia de aminoácidos, o selecciona un ejemplo del catálogo.' },
                { title: 'Elige el modo de predicción', desc: 'Selecciona Vista rápida, Estándar o Alta precisión según cuánta calidad y tiempo necesites.' },
                { title: 'Se encola en el supercomputador', desc: 'Tu secuencia se procesa con AlphaFold2 en GPUs NVIDIA A100 a través de Slurm, asignando los recursos del modo elegido.' },
                { title: 'Visualiza los resultados', desc: 'Obtén la estructura 3D interactiva, métricas de confianza (pLDDT, PAE) y descarga los archivos PDB/CIF.' },
              ].map((step, i) => (
                <li key={i} className="flex gap-3">
                  <span className="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold shrink-0">{i + 1}</span>
                  <div>
                    <p className="font-semibold text-secondary">{step.title}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{step.desc}</p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="mt-5 p-3 bg-blue-50 rounded-lg text-xs text-blue-700">
              <strong>Tip:</strong> Si no sabes qué secuencia usar, prueba uno de los ejemplos rápidos del catálogo.
            </div>

            <button onClick={() => setShowHowItWorks(false)} className="mt-4 w-full py-2 text-sm font-medium text-primary bg-primary/10 rounded-lg hover:bg-primary/20 transition-colors">
              Entendido
            </button>
          </div>
        </div>
      )}

      {/* Modal — Buscar en catálogo */}
      {showCatalog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowCatalog(false)} />
          <div className="relative bg-white rounded-2xl shadow-xl max-w-lg w-full p-6 max-h-[85vh] overflow-y-auto">
            <button onClick={() => setShowCatalog(false)} className="absolute top-4 right-4 p-1 text-gray-400 hover:text-gray-600 transition-colors">
              <XCircle className="w-5 h-5" />
            </button>

            <h2 className="text-lg font-bold text-secondary mb-1">Catálogo de proteínas</h2>
            <p className="text-xs text-gray-400 mb-3">22 proteínas con metadata real (UniProt, PDB) — click para cargar en Ingesta</p>

            <input
              type="text"
              value={catalogSearch}
              onChange={(e) => setCatalogSearch(e.target.value)}
              placeholder="Buscar proteína..."
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary mb-3"
              autoFocus
            />

            <div className="space-y-1 max-h-[50vh] overflow-y-auto">
              {catalogQuery.isLoading && (
                <div className="flex items-center justify-center py-8 text-gray-400 text-sm">
                  <Loader2 className="w-4 h-4 animate-spin mr-2" /> Cargando catálogo...
                </div>
              )}
              {catalogQuery.data?.length === 0 && (
                <p className="text-center text-sm text-gray-400 py-6">No se encontraron proteínas</p>
              )}
              {catalogQuery.data?.map((p: any) => (
                <button
                  key={p.protein_id}
                  type="button"
                  onClick={async () => {
                    try {
                      const detail = await getProteinDetail(p.protein_id);
                      setFastaInput(detail.fasta_ready);
                      setFilename(`${p.protein_id}.fasta`);
                    } catch {
                      if (p.fasta_ready) {
                        setFastaInput(p.fasta_ready);
                        setFilename(`${p.protein_id}.fasta`);
                      }
                    }
                    setShowCatalog(false);
                    setCatalogSearch('');
                  }}
                  className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-primary/5 border border-transparent hover:border-gray-200 transition-colors group"
                >
                  <div className="flex items-center justify-between">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-secondary group-hover:text-primary truncate">{p.protein_name}</p>
                      <p className="text-[11px] text-gray-400 truncate">{p.organism} · {p.category}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0 ml-2">
                      {p.uniprot_id && <span className="text-[9px] font-mono bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded">{p.uniprot_id}</span>}
                      {p.pdb_id && <span className="text-[9px] font-mono bg-green-50 text-green-600 px-1.5 py-0.5 rounded">{p.pdb_id}</span>}
                      <Badge variant="muted" className="text-[10px]">{p.length} aa</Badge>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
//  SECTION: RADAR (Job Monitor)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
function RadarSection({ historyEntries, refreshHistory, selectedJobId, setSelectedJobId, openInVisor }: {
  historyEntries: HistoryEntry[];
  refreshHistory: () => void;
  selectedJobId: string | null;
  setSelectedJobId: (id: string | null) => void;
  openInVisor: (id: string) => void;
}) {
  const activeAndRecent = historyEntries.slice(0, 10);
  const viewing = selectedJobId || activeAndRecent[0]?.job_id;

  return (
    <div className="p-6 h-full flex flex-col animate-slide-up">
      <div className="mb-4">
        <h2 className="text-xl font-bold text-secondary">Radar — Monitor de trabajos</h2>
        <p className="text-sm text-gray-500 mt-1">Seguimiento en tiempo real: estados <SciTooltip term="Slurm">Slurm</SciTooltip> y métricas de ejecución</p>
      </div>

      {activeAndRecent.length === 0 ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="w-16 h-16 rounded-2xl bg-gray-100 flex items-center justify-center mx-auto mb-4">
              <Radar className="w-8 h-8 text-gray-300" />
            </div>
            <p className="font-medium text-gray-500">Sin trabajos activos</p>
            <p className="text-sm text-gray-400 mt-1">Envía una predicción desde Ingesta para empezar</p>
          </div>
        </div>
      ) : (
        <div className="flex-1 grid lg:grid-cols-3 gap-4 min-h-0">
          <div className="space-y-2 overflow-auto lg:pr-2">
            <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-2">Trabajos ({activeAndRecent.length})</p>
            {activeAndRecent.map((entry) => (
              <button
                key={entry.job_id}
                onClick={() => setSelectedJobId(entry.job_id)}
                className={`w-full text-left p-3 rounded-xl border transition-all text-sm ${
                  viewing === entry.job_id ? 'border-primary/40 bg-primary/5 shadow-sm' : 'border-gray-200 bg-white hover:border-gray-300 hover:shadow-sm'
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <StatusIcon status={entry.status} />
                  <span className="font-medium text-secondary truncate flex-1">{entry.protein_name || entry.fasta_filename}</span>
                  <StatusBadge status={entry.status} />
                </div>
                <p className="text-[11px] text-gray-400 font-mono truncate">{entry.job_id}</p>
              </button>
            ))}
          </div>

          {viewing && <JobDetailPanel jobId={viewing} openInVisor={openInVisor} refreshHistory={refreshHistory} />}
        </div>
      )}
    </div>
  );
}

function JobDetailPanel({ jobId, openInVisor, refreshHistory }: { jobId: string; openInVisor: (id: string) => void; refreshHistory: () => void }) {
  const { data } = useQuery({
    queryKey: ['job-status', jobId],
    queryFn: () => getJobStatus(jobId),
    refetchInterval: (query) => {
      const s = query.state.data?.status;
      if (s === 'COMPLETED' || s === 'FAILED' || s === 'CANCELLED') return false;
      return 3000;
    },
  });

  const accountingQuery = useQuery({
    queryKey: ['job-accounting', jobId],
    queryFn: () => getJobAccounting(jobId),
  });

  useEffect(() => {
    if (data) {
      updateHistoryStatus(jobId, data.status);
      refreshHistory();
    }
  }, [data?.status]);

  const pipelineSteps = [
    { label: 'Validando secuencia FASTA', icon: Beaker },
    { label: 'Asignando nodo GPU en CESGA', icon: Cpu },
    { label: 'Iniciando contenedor Apptainer', icon: HardDrive },
    { label: 'Búsqueda de homólogos (MSA)', icon: Activity },
    { label: 'Ejecutando AlphaFold2', icon: Sparkles },
    { label: 'Plegando estructura 3D', icon: RotateCw },
    { label: 'Calculando métricas de confianza', icon: Gauge },
    { label: 'Generando ficheros PDB/mmCIF', icon: FileDown },
  ];

  const getActiveStep = () => {
    if (!data) return 0;
    if (data.status === 'PENDING') return 1;
    if (data.status === 'RUNNING') {
      const started = data.started_at ? new Date(data.started_at).getTime() : Date.now();
      const elapsed = (Date.now() - started) / 1000;
      return Math.min(Math.floor(elapsed / 1.5) + 3, 7);
    }
    if (data.status === 'COMPLETED') return pipelineSteps.length;
    return 0;
  };
  const activeStep = getActiveStep();

  const stageMap: Record<string, { label: string; progress: number; color: string }> = {
    PENDING: { label: 'En cola — esperando recursos del supercomputador', progress: 15, color: 'bg-amber-500' },
    RUNNING: { label: 'Ejecutando en nodo GPU NVIDIA A100', progress: 55 + Math.min(activeStep * 3, 30), color: 'bg-primary' },
    COMPLETED: { label: 'Predicción completada con éxito', progress: 100, color: 'bg-green-500' },
    FAILED: { label: 'Error en la predicción', progress: 100, color: 'bg-red-500' },
  };
  const stage = data ? (stageMap[data.status] || stageMap.PENDING) : stageMap.PENDING;

  return (
    <div className="lg:col-span-2 flex flex-col gap-4 overflow-auto">
      <Card>
        <CardContent className="p-5">
          <div className="flex items-center gap-3 mb-4">
            <StatusIcon status={data?.status || 'PENDING'} size="lg" />
            <div className="flex-1 min-w-0">
              <h3 className="font-bold text-secondary text-base">{stage.label}</h3>
              <p className="text-xs text-gray-400 font-mono truncate mt-0.5">{jobId}</p>
            </div>
            {data?.status === 'COMPLETED' && (
              <Button variant="success" onClick={() => openInVisor(jobId)}>
                <Eye className="w-4 h-4" /> Abrir en Visor
              </Button>
            )}
          </div>

          <Progress value={stage.progress} indicatorClassName={stage.color} className="h-3" />

          {data?.status === 'PENDING' && (
            <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-3">
              <Hourglass className="w-5 h-5 text-amber-500 shrink-0 animate-pulse" />
              <div>
                <p className="text-sm font-medium text-amber-800">Tu trabajo está en la cola</p>
                <p className="text-xs text-amber-600 mt-0.5">
                  <SciTooltip term="Slurm">Slurm</SciTooltip> asignará un nodo con <SciTooltip term="GPU A100">GPU A100</SciTooltip> cuando haya recursos disponibles.
                  Gestiona la espera con gracia — los supercomputadores atienden por prioridad.
                </p>
              </div>
            </div>
          )}

          {data && (
            <div className="grid grid-cols-3 gap-3 mt-4">
              <div className="p-2.5 bg-gray-50 rounded-lg text-center">
                <p className="text-[10px] text-gray-400 uppercase font-medium">Recursos</p>
                <p className="text-sm font-bold text-secondary mt-0.5">{data.gpus} GPU · {data.cpus} CPU</p>
              </div>
              <div className="p-2.5 bg-gray-50 rounded-lg text-center">
                <p className="text-[10px] text-gray-400 uppercase font-medium">Memoria</p>
                <p className="text-sm font-bold text-secondary mt-0.5">{data.memory_gb} GB</p>
              </div>
              <div className="p-2.5 bg-gray-50 rounded-lg text-center">
                <p className="text-[10px] text-gray-400 uppercase font-medium">Enviado</p>
                <p className="text-sm font-bold text-secondary mt-0.5">{new Date(data.created_at).toLocaleTimeString('es-ES')}</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid sm:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-1.5">
              <CircleDot className="w-4 h-4 text-primary" />
              Pipeline de ejecución
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {pipelineSteps.map((step, i) => {
                const done = i < activeStep;
                const current = i === activeStep && data?.status !== 'COMPLETED';
                const StepIcon = step.icon;
                return (
                  <div key={i} className={`flex items-center gap-2.5 text-xs py-1 transition-colors ${
                    done ? 'text-green-600' : current ? 'text-primary font-medium' : 'text-gray-300'
                  }`}>
                    {done ? <CheckCircle2 className="w-4 h-4 shrink-0" /> :
                     current ? <Loader2 className="w-4 h-4 animate-spin shrink-0" /> :
                     <StepIcon className="w-4 h-4 shrink-0" />}
                    {step.label}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-[#0d1117] border-gray-800">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-3">
              <Terminal className="w-3.5 h-3.5 text-gray-500" />
              <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider">Slurm Output</span>
            </div>
            <div className="font-mono text-[11px] leading-relaxed text-green-400 overflow-auto max-h-56">
              {accountingQuery.data?.logs ? (
                <pre className="whitespace-pre-wrap">{accountingQuery.data.logs}</pre>
              ) : (
                <>
                  <p className="text-gray-600">$ squeue --job {jobId}</p>
                  <p><span className="text-blue-400">[{new Date().toISOString().slice(0, 19)}]</span> Job submitted to FinisTerrae III</p>
                  <p><span className="text-blue-400">[INFO]</span> Partition: gpu-a100 | QOS: normal</p>
                  {data?.status !== 'PENDING' && <>
                    <p><span className="text-blue-400">[INFO]</span> Initializing Apptainer container...</p>
                    <p><span className="text-blue-400">[INFO]</span> AlphaFold2 v2.3.1 loaded</p>
                    <p><span className="text-yellow-400">[DEBUG]</span> Device 0: NVIDIA A100-SXM4 {data?.memory_gb || 32}GB</p>
                    <p><span className="text-yellow-400">[DEBUG]</span> Memory allocated: {(data?.memory_gb || 32) * 1024}MB</p>
                  </>}
                  {data?.status === 'RUNNING' && <>
                    <p><span className="text-cyan-400">[MSA]</span> Searching UniRef90 + BFD databases...</p>
                    <p><span className="text-cyan-400">[FOLD]</span> Running structure prediction...</p>
                  </>}
                  {data?.status === 'COMPLETED' && <>
                    <p><span className="text-green-400">[OK]</span> Prediction completed successfully</p>
                    <p><span className="text-green-400">[OK]</span> PDB and mmCIF files generated</p>
                  </>}
                  <p className="text-gray-600 animate-pulse mt-1">_</p>
                </>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {accountingQuery.data && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-1.5">
              <Gauge className="w-4 h-4 text-primary" />
              <SciTooltip term="HPC">Contabilidad HPC</SciTooltip>
            </CardTitle>
            <CardDescription>Recursos consumidos en el supercomputador CESGA</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: 'CPU hours', val: accountingQuery.data.accounting.cpu_hours.toFixed(4), icon: Cpu, bg: 'bg-blue-50', text: 'text-blue-700', accent: 'text-blue-500' },
                { label: 'GPU hours', val: accountingQuery.data.accounting.gpu_hours.toFixed(4), icon: Gauge, bg: 'bg-purple-50', text: 'text-purple-700', accent: 'text-purple-500' },
                { label: 'Memoria GB h', val: accountingQuery.data.accounting.memory_gb_hours.toFixed(3), icon: HardDrive, bg: 'bg-emerald-50', text: 'text-emerald-700', accent: 'text-emerald-500' },
                { label: 'Wall time', val: `${accountingQuery.data.accounting.total_wall_time_seconds}s`, icon: Clock, bg: 'bg-amber-50', text: 'text-amber-700', accent: 'text-amber-500' },
              ].map((m) => (
                <div key={m.label} className={`p-3 ${m.bg} rounded-xl text-center`}>
                  <m.icon className={`w-4 h-4 ${m.accent} mx-auto mb-1.5`} />
                  <p className={`text-base font-bold ${m.text}`}>{m.val}</p>
                  <p className={`text-[10px] ${m.accent} font-medium`}>{m.label}</p>
                </div>
              ))}
            </div>
            <div className="mt-3 grid grid-cols-3 gap-3">
              {[
                { label: 'CPU', value: accountingQuery.data.accounting.cpu_efficiency_percent },
                { label: 'GPU', value: accountingQuery.data.accounting.gpu_efficiency_percent },
                { label: 'Memoria', value: accountingQuery.data.accounting.memory_efficiency_percent },
              ].map((m) => (
                <div key={m.label}>
                  <div className="flex justify-between text-[10px] mb-1">
                    <span className="text-gray-500">{m.label}</span>
                    <span className="font-medium text-secondary">{m.value.toFixed(0)}%</span>
                  </div>
                  <Progress value={m.value} className="h-1.5" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}


// PAE mini thumbnail overlay for the 3D viewer
function PaeOverlay({ paeMatrix }: { paeMatrix: number[][] }) {
  const [expanded, setExpanded] = useState(false);

  const imgSrc = useMemo(() => {
    if (!paeMatrix || paeMatrix.length === 0) return null;
    const n = paeMatrix.length;
    const canvas = document.createElement('canvas');
    canvas.width = n;
    canvas.height = n;
    const ctx = canvas.getContext('2d')!;
    const imgData = ctx.createImageData(n, n);

    let maxVal = 0;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (paeMatrix[i][j] > maxVal) maxVal = paeMatrix[i][j];
    const safeMax = Math.max(maxVal, 1);

    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const norm = paeMatrix[i][j] / safeMax;
        const idx = (i * n + j) * 4;
        if (norm < 0.5) {
          const t = norm / 0.5;
          imgData.data[idx] = Math.round(25 + t * 230);
          imgData.data[idx + 1] = Math.round(100 + t * 155);
          imgData.data[idx + 2] = Math.round(200 - t * 50);
        } else {
          const t = (norm - 0.5) / 0.5;
          imgData.data[idx] = 255;
          imgData.data[idx + 1] = Math.round(255 - t * 180);
          imgData.data[idx + 2] = Math.round(150 - t * 150);
        }
        imgData.data[idx + 3] = 255;
      }
    }
    ctx.putImageData(imgData, 0, 0);
    return canvas.toDataURL();
  }, [paeMatrix]);

  if (!imgSrc) return null;

  return (
    <button
      onClick={() => setExpanded(!expanded)}
      className="group/pae bg-white/90 backdrop-blur-sm rounded-xl border border-gray-200/60 shadow-lg overflow-hidden transition-all duration-300 hover:shadow-xl"
      title="Click para ampliar PAE"
    >
      <div className="p-1.5">
        <p className="text-[8px] font-bold text-gray-500 uppercase tracking-wider mb-1 px-0.5">PAE</p>
        <img
          src={imgSrc}
          alt="PAE"
          className="rounded-lg"
          style={{
            width: expanded ? 180 : 90,
            height: expanded ? 180 : 90,
            imageRendering: 'pixelated',
            transition: 'all 0.3s ease',
          }}
        />
      </div>
    </button>
  );
}


// Overlay metric for the right-side panel
function OverlayMetric({ label, value, maxVal, color }: { label: string; value: number; maxVal: number; color: string }) {
  const pct = Math.min((value / maxVal) * 100, 100);
  return (
    <div>
      <div className="flex justify-between items-baseline">
        <p className="text-[10px] text-gray-600">{label}</p>
        <p className="text-xs font-bold" style={{ color }}>{value}</p>
      </div>
      <div className="w-full h-1.5 bg-gray-100 rounded-full mt-0.5 overflow-hidden">
        <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, backgroundColor: color }} />
      </div>
    </div>
  );
}


// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
//  SECTION: VISOR
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
function VisorSection({ viewingJob, historyEntries, openInVisor }: {
  viewingJob: ViewingJob | null;
  historyEntries: HistoryEntry[];
  openInVisor: (id: string) => void;
}) {
  const completedJobs = historyEntries.filter(h => h.status === 'COMPLETED');
  const [demoProtein, setDemoProtein] = useState<'1UBQ' | '1CRN' | '4HHB'>('1UBQ');
  const [demoStyle, setDemoStyle] = useState<'spectrum' | 'chain'>('spectrum');

  const demoProteins = [
    { id: '1UBQ' as const, name: 'Ubiquitina', organism: 'Homo sapiens', residues: 76, desc: 'Reguladora presente en todos los tejidos eucariotas' },
    { id: '1CRN' as const, name: 'Crambin', organism: 'Crambe hispanica', residues: 46, desc: 'Proteina vegetal, modelo clasico en cristalografia' },
    { id: '4HHB' as const, name: 'Hemoglobina', organism: 'Homo sapiens', residues: 574, desc: 'Transporta oxigeno — estructura tetramerica' },
  ];
  const currentDemo = demoProteins.find(d => d.id === demoProtein)!;

  if (!viewingJob || !viewingJob.outputs) {
    return (
      <div className="p-6 animate-slide-up">
        <div className="mb-5">
          <h2 className="text-xl font-bold text-secondary">Visor de resultados</h2>
          <p className="text-sm text-gray-500 mt-1">Explora estructuras 3D interactivas — demo con proteinas reales de <SciTooltip term="PDB">RCSB PDB</SciTooltip></p>
        </div>

        <div className="grid lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <FlaskConical className="w-4 h-4 text-primary" />
                      {currentDemo.name}
                      <Badge variant="info">PDB:{demoProtein}</Badge>
                    </CardTitle>
                    <CardDescription className="mt-1">{currentDemo.organism} | {currentDemo.residues} residuos | {currentDemo.desc}</CardDescription>
                  </div>
                  <div className="flex gap-1">
                    <Button variant={demoStyle === 'spectrum' ? 'default' : 'ghost'} size="sm" onClick={() => setDemoStyle('spectrum')}>Arcoiris</Button>
                    <Button variant={demoStyle === 'chain' ? 'default' : 'ghost'} size="sm" onClick={() => setDemoStyle('chain')}>Cadenas</Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <MolViewer pdbId={demoProtein} style={demoStyle} height={420} />
                <div className="flex items-center gap-2 mt-3 justify-center">
                  {demoProteins.map((dp) => (
                    <Button key={dp.id} variant={demoProtein === dp.id ? 'default' : 'secondary'} size="sm"
                      onClick={() => setDemoProtein(dp.id)}>
                      {dp.name}
                    </Button>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-1.5"><HelpCircle className="w-4 h-4 text-gray-400" /> Leyenda <SciTooltip term="pLDDT">pLDDT</SciTooltip></CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2.5">
                  {[
                    { color: '#0053d6', label: 'Muy alta (>90)', desc: 'Estructura definida con alta fiabilidad' },
                    { color: '#65cbf3', label: 'Alta (70-90)', desc: 'Pliegue general es correcto' },
                    { color: '#ffdb13', label: 'Media (50-70)', desc: 'Baja confianza, posible desorden' },
                    { color: '#ff7d45', label: 'Baja (<50)', desc: 'Region desordenada o no predicible' },
                  ].map((item) => (
                    <div key={item.color} className="flex items-start gap-2.5">
                      <span className="w-3 h-3 rounded-sm shrink-0 mt-0.5 shadow-sm" style={{ backgroundColor: item.color }} />
                      <div>
                        <p className="text-xs font-medium text-secondary">{item.label}</p>
                        <p className="text-[10px] text-gray-400 leading-tight">{item.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-indigo-50 to-blue-50 border-indigo-200/50">
              <CardContent className="p-4">
                <h4 className="text-xs font-semibold text-indigo-700 mb-2.5 flex items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5" /> Controles del visor
                </h4>
                <ul className="text-xs text-gray-600 space-y-2">
                  {[
                    'Arrastra para rotar la molecula',
                    'Scroll para hacer zoom',
                    'Click derecho + arrastrar para mover',
                    'Las estructuras giran automaticamente',
                  ].map((tip, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="w-1 h-1 rounded-full bg-indigo-400 mt-1.5 shrink-0" />
                      {tip}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            {completedJobs.length > 0 && (
              <Card>
                <CardHeader className="pb-1">
                  <CardTitle>Resultados listos</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-1.5">
                    {completedJobs.map((job) => (
                      <button key={job.job_id} onClick={() => openInVisor(job.job_id)}
                        className="w-full flex items-center gap-2 p-2.5 rounded-lg bg-green-50 text-left hover:bg-green-100 transition-colors">
                        <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium text-secondary truncate">{job.protein_name || job.fasta_filename}</p>
                        </div>
                        <ArrowRight className="w-3 h-3 text-green-400" />
                      </button>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    );
  }

  const o = viewingJob.outputs;
  const a = viewingJob.accounting;
  const conf = o?.structural_data?.confidence;
  const bio = o?.biological_data;
  const meta = o?.protein_metadata;

  if (!conf) {
    return (
      <div className="p-6 animate-slide-up">
        <Card><CardContent className="p-10 text-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto mb-3" />
          <p className="text-sm text-gray-500">Cargando datos de estructura...</p>
          <p className="text-xs text-gray-400 mt-1">Los resultados aún no están disponibles para este job.</p>
        </CardContent></Card>
      </div>
    );
  }

  const total = Object.values(conf.plddt_histogram || {}).reduce((s: number, v: number) => s + v, 0) || 1;

  const downloadFile = (content: string, name: string) => {
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const el = document.createElement('a');
    el.href = url; el.download = name; el.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-6 animate-slide-up">
      <div className="grid lg:grid-cols-[1fr_320px] gap-4 h-[calc(100vh-120px)]">
        {/* Left: 3D viewer with overlays */}
        <Card className="flex flex-col">
          <CardHeader className="pb-2 shrink-0">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-3">
                <CardTitle className="flex items-center gap-2">
                  <Eye className="w-4 h-4 text-primary" />
                  {meta ? meta.protein_name : 'Estructura 3D'}
                </CardTitle>
                <div className="flex items-center gap-1.5">
                  <div className="w-7 h-7 rounded-lg flex items-center justify-center text-white font-bold text-xs shadow"
                    style={{ backgroundColor: getPlddtColor(conf.plddt_mean) }}>
                    {conf.plddt_mean.toFixed(0)}
                  </div>
                  <span className="text-[10px] text-gray-400">pLDDT</span>
                </div>
              </div>
              <div className="flex gap-1.5 flex-wrap">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="secondary" size="sm" onClick={() => downloadFile(o.structural_data.pdb_file, `${viewingJob.jobId}.pdb`)}>
                      <Download className="w-3.5 h-3.5" /> PDB
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Descargar coordenadas en formato PDB</TooltipContent>
                </Tooltip>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="secondary" size="sm" onClick={() => downloadFile(o.structural_data.cif_file, `${viewingJob.jobId}.cif`)}>
                      <Download className="w-3.5 h-3.5" /> mmCIF
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Descargar en formato mmCIF (mas moderno)</TooltipContent>
                </Tooltip>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="secondary" size="sm" onClick={() => downloadFile(JSON.stringify({
                      plddt_mean: conf.plddt_mean,
                      mean_pae: conf.mean_pae,
                      plddt_histogram: conf.plddt_histogram,
                      plddt_per_residue: conf.plddt_per_residue,
                      pae_matrix: conf.pae_matrix,
                    }, null, 2), `${viewingJob.jobId}_confidence.json`)}>
                      <Download className="w-3.5 h-3.5" /> JSON
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>JSON con pLDDT, PAE y metricas de confianza</TooltipContent>
                </Tooltip>
                {a?.logs && (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button variant="secondary" size="sm" onClick={() => downloadFile(a.logs, `${viewingJob.jobId}_logs.txt`)}>
                        <Terminal className="w-3.5 h-3.5" /> Logs
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Logs completos del supercomputador</TooltipContent>
                  </Tooltip>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent className="flex-1 min-h-0 relative">
            <div className="relative h-full">
              <MolViewer pdbData={o.structural_data.pdb_file} plddtPerResidue={conf.plddt_per_residue} height={0} />

              {/* PAE Heatmap thumbnail overlay — bottom left */}
              <div className="absolute bottom-4 left-4 z-10">
                <PaeOverlay paeMatrix={conf.pae_matrix} />
              </div>

              {/* Quick metrics overlay — right side */}
              <div className="absolute top-4 right-4 z-10 bg-white/90 backdrop-blur-sm rounded-xl border border-gray-200/60 shadow-lg p-3 space-y-2 w-40">
                <p className="text-[9px] font-bold text-gray-500 uppercase tracking-wider">Métricas</p>
                <OverlayMetric label="Toxicidad" value={bio?.toxicity_alerts?.length ?? 0} maxVal={10}
                  color={(bio?.toxicity_alerts?.length ?? 0) > 0 ? '#f59e0b' : '#22c55e'} />
                <OverlayMetric label="Solubilidad" value={Math.round(bio?.solubility_score ?? 0)} maxVal={100}
                  color={(bio?.solubility_score ?? 0) > 50 ? '#22c55e' : (bio?.solubility_score ?? 0) > 30 ? '#f59e0b' : '#ef4444'} />
                {a && (
                  <div>
                    <p className="text-[10px] text-gray-500 mb-0.5">HPC</p>
                    <p className="text-[9px] font-mono text-gray-600">{a.accounting.cpu_hours.toFixed(2)} / {a.accounting.gpu_hours.toFixed(2)} h</p>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Right sidebar: all detailed data, scrollable */}
        <div className="space-y-3 overflow-y-auto pr-1 scrollbar-thin">
          {/* Confianza del modelo */}
          <Card>
            <CardHeader className="pb-1">
              <CardTitle className="text-sm">Confianza del modelo</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-3 mb-3">
                <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-white font-bold text-base shadow-lg"
                  style={{ backgroundColor: getPlddtColor(conf.plddt_mean) }}>
                  {conf.plddt_mean.toFixed(0)}
                </div>
                <div>
                  <p className="text-sm font-bold text-secondary"><SciTooltip term="pLDDT">pLDDT</SciTooltip>: {conf.plddt_mean.toFixed(1)}</p>
                  <p className="text-[10px] text-gray-400"><SciTooltip term="PAE">PAE</SciTooltip> medio: {conf.mean_pae.toFixed(1)} Å</p>
                </div>
              </div>
              {([
                { key: 'very_high' as const, label: '>90', color: '#0053d6' },
                { key: 'high' as const, label: '70-90', color: '#65cbf3' },
                { key: 'medium' as const, label: '50-70', color: '#ffdb13' },
                { key: 'low' as const, label: '<50', color: '#ff7d45' },
              ]).map((r) => {
                const count = conf.plddt_histogram[r.key];
                const pct = total > 0 ? (count / total) * 100 : 0;
                return (
                  <div key={r.key} className="mb-2">
                    <div className="flex justify-between text-[10px] mb-0.5">
                      <span className="flex items-center gap-1">
                        <span className="w-2 h-2 rounded-sm" style={{ backgroundColor: r.color }} />
                        {r.label}
                      </span>
                      <span className="font-medium text-secondary">{count} ({pct.toFixed(0)}%)</span>
                    </div>
                    <div className="w-full bg-gray-100 rounded-full h-1.5">
                      <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, backgroundColor: r.color }} />
                    </div>
                  </div>
                );
              })}
              {(() => {
                const lowPct = total > 0 ? ((conf.plddt_histogram.low + conf.plddt_histogram.medium) / total) * 100 : 0;
                if (conf.plddt_histogram.low === 0 && lowPct <= 30) return (
                  <div className="mt-2 p-2 bg-green-50 border border-green-200 rounded-lg flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-green-500 shrink-0 mt-0.5" />
                    <p className="text-[10px] text-green-700">Alta confianza general</p>
                  </div>
                );
                return (
                  <div className="mt-2 p-2 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-2">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                    <p className="text-[10px] text-amber-700">{lowPct.toFixed(0)}% confianza media/baja</p>
                  </div>
                );
              })()}
            </CardContent>
          </Card>

          {/* Salud de la proteína */}
          {bio && (
          <Card>
            <CardHeader className="pb-1">
              <CardTitle className="text-sm flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-primary" />
                Salud de la proteína
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2.5">
                <MetricRow icon={Droplets} label="Solubilidad" value={`${bio.solubility_score.toFixed(0)}/100`} sub={bio.solubility_prediction}
                  color={bio.solubility_score > 50 ? 'green' : bio.solubility_score > 30 ? 'yellow' : 'red'} />
                <MetricRow icon={Activity} label="Estabilidad" value={bio.instability_index.toFixed(1)} sub={bio.stability_status}
                  color={bio.instability_index < 40 ? 'green' : bio.instability_index < 60 ? 'yellow' : 'red'} />
                <MetricRow icon={AlertTriangle} label="Toxicidad"
                  value={bio.toxicity_alerts.length > 0 ? `${bio.toxicity_alerts.length} alerta${bio.toxicity_alerts.length > 1 ? 's' : ''}` : 'Sin alertas'}
                  color={bio.toxicity_alerts.length > 0 ? 'yellow' : 'green'} />
                <MetricRow icon={Shield} label="Alergenicidad"
                  value={bio.allergenicity_alerts.length > 0 ? `${bio.allergenicity_alerts.length} alerta${bio.allergenicity_alerts.length > 1 ? 's' : ''}` : 'Sin alertas'}
                  color={bio.allergenicity_alerts.length > 0 ? 'red' : 'green'} />
              </div>
              <div className="mt-3 pt-3 border-t border-gray-100">
                <p className="text-[10px] text-gray-400 uppercase font-medium mb-1.5">Estructura secundaria</p>
                <div className="flex gap-0.5 h-2.5 rounded-full overflow-hidden">
                  <div className="bg-red-500 rounded-l-full" style={{ width: `${bio.secondary_structure_prediction.helix_percent}%` }} />
                  <div className="bg-blue-500" style={{ width: `${bio.secondary_structure_prediction.strand_percent}%` }} />
                  <div className="bg-gray-300 rounded-r-full" style={{ width: `${bio.secondary_structure_prediction.coil_percent}%` }} />
                </div>
                <div className="flex justify-between mt-1 text-[9px] text-gray-400">
                  <span><span className="inline-block w-1.5 h-1.5 rounded-sm bg-red-500 mr-0.5" />Hélice {bio.secondary_structure_prediction.helix_percent.toFixed(0)}%</span>
                  <span><span className="inline-block w-1.5 h-1.5 rounded-sm bg-blue-500 mr-0.5" />Lámina {bio.secondary_structure_prediction.strand_percent.toFixed(0)}%</span>
                  <span><span className="inline-block w-1.5 h-1.5 rounded-sm bg-gray-300 mr-0.5" />Coil {bio.secondary_structure_prediction.coil_percent.toFixed(0)}%</span>
                </div>
              </div>
            </CardContent>
          </Card>
          )}

          {/* HPC */}
          {a && (
            <Card>
              <CardHeader className="pb-1">
                <CardTitle className="text-sm"><SciTooltip term="HPC">Coste HPC</SciTooltip></CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-2">
                  <div className="p-2 bg-blue-50 rounded-lg text-center">
                    <p className="text-xs font-bold text-blue-700">{a.accounting.cpu_hours.toFixed(4)}</p>
                    <p className="text-[9px] text-blue-500">CPU h</p>
                  </div>
                  <div className="p-2 bg-purple-50 rounded-lg text-center">
                    <p className="text-xs font-bold text-purple-700">{a.accounting.gpu_hours.toFixed(4)}</p>
                    <p className="text-[9px] text-purple-500">GPU h</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* PAE interactivo completo */}
          <Card>
            <CardHeader className="pb-1">
              <CardTitle className="text-sm flex items-center gap-1.5">
                <Gauge className="w-3.5 h-3.5 text-primary" />
                <SciTooltip term="PAE">PAE</SciTooltip> interactivo
              </CardTitle>
            </CardHeader>
            <CardContent>
              <PaeHeatmap paeMatrix={conf.pae_matrix} />
            </CardContent>
          </Card>

          {/* pLDDT por residuo */}
          <Card>
            <CardHeader className="pb-1">
              <CardTitle className="text-sm flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-primary" />
                pLDDT por residuo
              </CardTitle>
            </CardHeader>
            <CardContent>
              <PlddtChart plddtPerResidue={conf.plddt_per_residue} />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}


// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
//  SECTION: COMPARAR
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
function CompararSection({ historyEntries }: { historyEntries: HistoryEntry[] }) {
  const queryClient = useQueryClient();
  const completedJobs = historyEntries.filter(h => h.status === 'COMPLETED');

  const [leftId, setLeftId] = useState<string | null>(null);
  const [rightId, setRightId] = useState<string | null>(null);

  const leftQuery = useQuery({
    queryKey: ['compare-outputs', leftId],
    queryFn: async () => {
      const [outputs, accounting] = await Promise.all([
        queryClient.fetchQuery({ queryKey: ['job-outputs', leftId], queryFn: () => getJobOutputs(leftId!) }),
        queryClient.fetchQuery({ queryKey: ['job-accounting', leftId], queryFn: () => getJobAccounting(leftId!) }),
      ]);
      return { outputs, accounting };
    },
    enabled: !!leftId,
  });

  const rightQuery = useQuery({
    queryKey: ['compare-outputs', rightId],
    queryFn: async () => {
      const [outputs, accounting] = await Promise.all([
        queryClient.fetchQuery({ queryKey: ['job-outputs', rightId], queryFn: () => getJobOutputs(rightId!) }),
        queryClient.fetchQuery({ queryKey: ['job-accounting', rightId], queryFn: () => getJobAccounting(rightId!) }),
      ]);
      return { outputs, accounting };
    },
    enabled: !!rightId,
  });

  const swapSides = () => {
    const tmp = leftId;
    setLeftId(rightId);
    setRightId(tmp);
  };

  if (completedJobs.length < 2) {
    return (
      <div className="p-6 animate-slide-up">
        <div className="mb-5">
          <h2 className="text-xl font-bold text-secondary flex items-center gap-2">
            <GitCompareArrows className="w-5 h-5 text-primary" />
            Comparar predicciones
          </h2>
          <p className="text-sm text-gray-500 mt-1">Compara dos estructuras lado a lado para analizar diferencias</p>
        </div>
        <Card>
          <CardContent className="p-12 text-center">
            <div className="w-16 h-16 rounded-2xl bg-gray-100 flex items-center justify-center mx-auto mb-4">
              <GitCompareArrows className="w-8 h-8 text-gray-300" />
            </div>
            <p className="font-medium text-gray-500">Necesitas al menos 2 predicciones completadas</p>
            <p className="text-sm text-gray-400 mt-1">
              {completedJobs.length === 0
                ? 'Aún no tienes ningún resultado. Envía tu primera predicción en Ingesta.'
                : `Tienes ${completedJobs.length} resultado. Envía otra predicción para poder comparar.`}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const renderSelector = (side: 'left' | 'right', selectedId: string | null, setId: (id: string | null) => void, otherId: string | null) => (
    <select
      value={selectedId || ''}
      onChange={(e) => setId(e.target.value || null)}
      className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary shadow-sm"
    >
      <option value="">Selecciona {side === 'left' ? 'proteína A' : 'proteína B'}...</option>
      {completedJobs.map((job) => (
        <option key={job.job_id} value={job.job_id} disabled={job.job_id === otherId}>
          {job.protein_name || job.fasta_filename} ({job.job_id.slice(-8)})
        </option>
      ))}
    </select>
  );

  const renderCompareCard = (data: { outputs: JobOutputsResponse; accounting: JobAccountingResponse } | undefined, isLoading: boolean, label: string) => {
    if (isLoading) return (
      <div className="flex-1">
        <Card className="h-full"><CardContent className="p-8 text-center">
          <Loader2 className="w-6 h-6 animate-spin text-primary mx-auto mb-2" />
          <p className="text-xs text-gray-400">Cargando {label}...</p>
        </CardContent></Card>
      </div>
    );

    if (!data) return (
      <div className="flex-1">
        <Card className="h-full border-dashed"><CardContent className="p-8 text-center">
          <div className="w-12 h-12 rounded-xl bg-gray-100 flex items-center justify-center mx-auto mb-3">
            <Eye className="w-6 h-6 text-gray-300" />
          </div>
          <p className="text-sm text-gray-400">Selecciona {label}</p>
        </CardContent></Card>
      </div>
    );

    const o = data.outputs;
    const a = data.accounting;
    const conf = o.structural_data?.confidence;
    const bio = o.biological_data;
    const meta = o.protein_metadata;

    if (!conf) return (
      <div className="flex-1">
        <Card className="h-full"><CardContent className="p-8 text-center">
          <AlertTriangle className="w-6 h-6 text-amber-400 mx-auto mb-2" />
          <p className="text-xs text-gray-500">Datos no disponibles</p>
        </CardContent></Card>
      </div>
    );

    const total = Object.values(conf.plddt_histogram).reduce((s, v) => s + v, 0) || 1;

    return (
      <div className="flex-1 space-y-3 min-w-0">
        {/* Header proteína */}
        {meta && (
          <Card>
            <CardContent className="p-3">
              <div className="flex items-center gap-2">
                <FlaskConical className="w-4 h-4 text-primary shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-secondary truncate">{meta.protein_name}</p>
                  <p className="text-[10px] text-gray-400 truncate">{meta.organism} · {meta.uniprot_id} · PDB:{meta.pdb_id}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* 3D Viewer */}
        <Card>
          <CardContent className="p-2">
            <MolViewer pdbData={o.structural_data.pdb_file} plddtPerResidue={conf.plddt_per_residue} height={280} />
          </CardContent>
        </Card>

        {/* Confianza */}
        <Card>
          <CardHeader className="pb-1 pt-3 px-4">
            <CardTitle className="text-xs flex items-center gap-1.5">
              <SciTooltip term="pLDDT">pLDDT</SciTooltip>
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-3">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-bold text-sm shadow"
                style={{ backgroundColor: getPlddtColor(conf.plddt_mean) }}>
                {conf.plddt_mean.toFixed(0)}
              </div>
              <div>
                <p className="text-xs font-semibold text-secondary">pLDDT: {conf.plddt_mean.toFixed(1)}</p>
                <p className="text-[10px] text-gray-400">PAE medio: {conf.mean_pae.toFixed(1)} Å</p>
              </div>
            </div>
            {([
              { key: 'very_high' as const, label: '>90', color: '#0053d6' },
              { key: 'high' as const, label: '70-90', color: '#65cbf3' },
              { key: 'medium' as const, label: '50-70', color: '#ffdb13' },
              { key: 'low' as const, label: '<50', color: '#ff7d45' },
            ]).map((r) => {
              const count = conf.plddt_histogram[r.key];
              const pct = total > 0 ? (count / total) * 100 : 0;
              return (
                <div key={r.key} className="mb-1.5">
                  <div className="flex justify-between text-[10px] mb-0.5">
                    <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm" style={{ backgroundColor: r.color }} />{r.label}</span>
                    <span className="font-medium text-secondary">{count} ({pct.toFixed(0)}%)</span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-1"><div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: r.color }} /></div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        {/* Salud biológica */}
        {bio && (
          <Card>
            <CardHeader className="pb-1 pt-3 px-4">
              <CardTitle className="text-xs flex items-center gap-1.5">
                <Activity className="w-3 h-3 text-primary" /> Datos biológicos
              </CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-3">
              <div className="space-y-1.5">
                <CompactMetric label="Solubilidad" value={`${bio.solubility_score.toFixed(0)}/100`} sub={bio.solubility_prediction}
                  color={bio.solubility_score > 50 ? 'green' : bio.solubility_score > 30 ? 'yellow' : 'red'} />
                <CompactMetric label="Estabilidad" value={bio.instability_index.toFixed(1)} sub={bio.stability_status}
                  color={bio.instability_index < 40 ? 'green' : bio.instability_index < 60 ? 'yellow' : 'red'} />
                <CompactMetric label="Toxicidad"
                  value={bio.toxicity_alerts.length > 0 ? `${bio.toxicity_alerts.length} alerta${bio.toxicity_alerts.length > 1 ? 's' : ''}` : 'Sin alertas'}
                  color={bio.toxicity_alerts.length > 0 ? 'yellow' : 'green'} />
                <CompactMetric label="Alergenicidad"
                  value={bio.allergenicity_alerts.length > 0 ? `${bio.allergenicity_alerts.length} alerta${bio.allergenicity_alerts.length > 1 ? 's' : ''}` : 'Sin alertas'}
                  color={bio.allergenicity_alerts.length > 0 ? 'red' : 'green'} />
              </div>
              <div className="mt-2 pt-2 border-t border-gray-100">
                <div className="flex gap-0.5 h-2 rounded-full overflow-hidden">
                  <div className="bg-red-500 rounded-l-full" style={{ width: `${bio.secondary_structure_prediction.helix_percent}%` }} />
                  <div className="bg-blue-500" style={{ width: `${bio.secondary_structure_prediction.strand_percent}%` }} />
                  <div className="bg-gray-300 rounded-r-full" style={{ width: `${bio.secondary_structure_prediction.coil_percent}%` }} />
                </div>
                <div className="flex justify-between mt-1 text-[8px] text-gray-400">
                  <span>α {bio.secondary_structure_prediction.helix_percent.toFixed(0)}%</span>
                  <span>β {bio.secondary_structure_prediction.strand_percent.toFixed(0)}%</span>
                  <span>Coil {bio.secondary_structure_prediction.coil_percent.toFixed(0)}%</span>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* HPC */}
        {a && (
          <Card>
            <CardHeader className="pb-1 pt-3 px-4">
              <CardTitle className="text-xs"><SciTooltip term="HPC">HPC</SciTooltip></CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-3">
              <div className="grid grid-cols-2 gap-1.5">
                <div className="p-1.5 bg-blue-50 rounded text-center">
                  <p className="text-[10px] font-bold text-blue-700">{a.accounting.cpu_hours.toFixed(4)}</p>
                  <p className="text-[8px] text-blue-500">CPU h</p>
                </div>
                <div className="p-1.5 bg-purple-50 rounded text-center">
                  <p className="text-[10px] font-bold text-purple-700">{a.accounting.gpu_hours.toFixed(4)}</p>
                  <p className="text-[8px] text-purple-500">GPU h</p>
                </div>
              </div>
              {a.sequence_properties && (
                <div className="mt-1.5 text-[9px] text-gray-400 flex gap-2">
                  <span>{a.sequence_properties.length} aa</span>
                  <span>{a.sequence_properties.molecular_weight_kda.toFixed(1)} kDa</span>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    );
  };

  // Summary comparison table (only when both loaded)
  const renderDiffSummary = () => {
    if (!leftQuery.data || !rightQuery.data) return null;
    const L = leftQuery.data;
    const R = rightQuery.data;
    const cL = L.outputs.structural_data.confidence;
    const cR = R.outputs.structural_data.confidence;
    const bL = L.outputs.biological_data;
    const bR = R.outputs.biological_data;

    const rows = [
      { label: 'pLDDT medio', left: cL.plddt_mean.toFixed(1), right: cR.plddt_mean.toFixed(1), better: cL.plddt_mean > cR.plddt_mean ? 'left' : cR.plddt_mean > cL.plddt_mean ? 'right' : 'tie' },
      { label: 'PAE medio (Å)', left: cL.mean_pae.toFixed(1), right: cR.mean_pae.toFixed(1), better: cL.mean_pae < cR.mean_pae ? 'left' : cR.mean_pae < cL.mean_pae ? 'right' : 'tie' },
      { label: 'Solubilidad', left: `${bL.solubility_score.toFixed(0)}/100`, right: `${bR.solubility_score.toFixed(0)}/100`, better: bL.solubility_score > bR.solubility_score ? 'left' : bR.solubility_score > bL.solubility_score ? 'right' : 'tie' },
      { label: 'Estabilidad (índice)', left: bL.instability_index.toFixed(1), right: bR.instability_index.toFixed(1), better: bL.instability_index < bR.instability_index ? 'left' : bR.instability_index < bL.instability_index ? 'right' : 'tie' },
      { label: 'Alertas toxicidad', left: String(bL.toxicity_alerts.length), right: String(bR.toxicity_alerts.length), better: bL.toxicity_alerts.length < bR.toxicity_alerts.length ? 'left' : bR.toxicity_alerts.length < bL.toxicity_alerts.length ? 'right' : 'tie' },
      { label: 'Hélice α (%)', left: bL.secondary_structure_prediction.helix_percent.toFixed(0), right: bR.secondary_structure_prediction.helix_percent.toFixed(0), better: 'tie' as const },
      { label: 'Lámina β (%)', left: bL.secondary_structure_prediction.strand_percent.toFixed(0), right: bR.secondary_structure_prediction.strand_percent.toFixed(0), better: 'tie' as const },
      { label: 'GPU hours', left: L.accounting.accounting.gpu_hours.toFixed(4), right: R.accounting.accounting.gpu_hours.toFixed(4), better: L.accounting.accounting.gpu_hours < R.accounting.accounting.gpu_hours ? 'left' : R.accounting.accounting.gpu_hours < L.accounting.accounting.gpu_hours ? 'right' : 'tie' },
    ];

    const nameL = L.outputs.protein_metadata?.protein_name || 'Proteína A';
    const nameR = R.outputs.protein_metadata?.protein_name || 'Proteína B';

    return (
      <Card className="mt-4">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-sm">
            <ArrowLeftRight className="w-4 h-4 text-primary" />
            Resumen comparativo
          </CardTitle>
          <CardDescription className="text-xs">{nameL} vs {nameR} — el fondo verde indica la mejor métrica</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-2 px-2 text-gray-500 font-medium">Métrica</th>
                  <th className="text-center py-2 px-2 text-gray-500 font-medium">{nameL}</th>
                  <th className="text-center py-2 px-2 text-gray-500 font-medium">{nameR}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.label} className="border-b border-gray-50 hover:bg-gray-50/50">
                    <td className="py-1.5 px-2 text-gray-600">{row.label}</td>
                    <td className={`py-1.5 px-2 text-center font-semibold ${row.better === 'left' ? 'text-green-700 bg-green-50' : 'text-secondary'}`}>
                      {row.left}
                    </td>
                    <td className={`py-1.5 px-2 text-center font-semibold ${row.better === 'right' ? 'text-green-700 bg-green-50' : 'text-secondary'}`}>
                      {row.right}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="p-6 animate-slide-up">
      <div className="mb-5">
        <h2 className="text-xl font-bold text-secondary flex items-center gap-2">
          <GitCompareArrows className="w-5 h-5 text-primary" />
          Comparar predicciones
        </h2>
        <p className="text-sm text-gray-500 mt-1">
          Compara dos resultados lado a lado — estructura 3D, confianza y propiedades biológicas
        </p>
      </div>

      {/* Selectors */}
      <div className="flex items-center gap-3 mb-5">
        {renderSelector('left', leftId, setLeftId, rightId)}
        <Tooltip>
          <TooltipTrigger asChild>
            <button onClick={swapSides} disabled={!leftId && !rightId}
              className="p-2 rounded-lg bg-gray-100 hover:bg-primary/10 hover:text-primary text-gray-400 transition-colors disabled:opacity-30 shrink-0">
              <ArrowLeftRight className="w-4 h-4" />
            </button>
          </TooltipTrigger>
          <TooltipContent>Intercambiar lados</TooltipContent>
        </Tooltip>
        {renderSelector('right', rightId, setRightId, leftId)}
      </div>

      {/* Side by side */}
      <div className="flex gap-4">
        {renderCompareCard(leftQuery.data, leftQuery.isLoading && !!leftId, 'proteína A')}
        {renderCompareCard(rightQuery.data, rightQuery.isLoading && !!rightId, 'proteína B')}
      </div>

      {/* Diff summary table */}
      {renderDiffSummary()}
    </div>
  );
}

function CompactMetric({ label, value, sub, color }: { label: string; value: string; sub?: string; color: string }) {
  const dotColor = color === 'green' ? 'bg-green-500' : color === 'yellow' ? 'bg-amber-500' : 'bg-red-500';
  return (
    <div className="flex items-center gap-2 py-0.5">
      <span className={`w-2 h-2 rounded-full ${dotColor} shrink-0`} />
      <span className="text-[10px] text-gray-500 flex-1">{label}</span>
      <div className="text-right">
        <span className="text-[10px] font-semibold text-secondary">{value}</span>
        {sub && <span className="text-[9px] text-gray-400 ml-1 capitalize">{sub}</span>}
      </div>
    </div>
  );
}


// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
//  SECTION: CATALOG
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
function CatalogSection({ search, setSearch, category, setCategory, onSelectProtein }: {
  search: string; setSearch: (s: string) => void;
  category: string; setCategory: (c: string) => void;
  onSelectProtein: (fasta: string, name: string) => void;
}) {
  const categories = ['all', 'enzyme', 'transport', 'signaling', 'immune', 'hormone', 'reporter', 'structural', 'oncology', 'dna-replication'];

  const proteinsQuery = useQuery({
    queryKey: ['proteins', category, search],
    queryFn: () => getProteins({ category: category === 'all' ? undefined : category, search: search || undefined }),
  });

  const loadProtein = async (proteinId: string) => {
    try {
      const detail = await getProteinDetail(proteinId);
      onSelectProtein(detail.fasta_ready, detail.protein_name);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="p-6 animate-slide-up">
      <div className="mb-5">
        <h2 className="text-xl font-bold text-secondary">Catálogo de proteinas</h2>
        <p className="text-sm text-gray-500 mt-1">22 proteinas con metadata real (UniProt, PDB) — click para cargar en Ingesta</p>
      </div>

      <div className="flex gap-3 mb-5">
        <input type="text" placeholder="Buscar proteina..." value={search} onChange={(e) => setSearch(e.target.value)}
          className="flex-1 px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary bg-white shadow-sm" />
        <select value={category} onChange={(e) => setCategory(e.target.value)}
          className="px-4 py-2.5 border border-gray-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary/30 shadow-sm">
          <option value="all">Todas las categorias</option>
          {categories.slice(1).map(c => <option key={c} value={c}>{getCategoryLabel(c)}</option>)}
        </select>
      </div>

      {proteinsQuery.isLoading && (
        <div className="text-center py-16">
          <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto" />
          <p className="text-gray-500 text-sm mt-4 font-medium">Cargando catalogo...</p>
          <p className="text-xs text-gray-400 mt-1">El servidor puede tardar ~30s en despertar (cold-start)</p>
        </div>
      )}

      {proteinsQuery.data && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {proteinsQuery.data.map((p: any) => (
            <Card key={p.protein_id} className="hover:border-primary/30 hover:shadow-md transition-all cursor-pointer group"
              onClick={() => loadProtein(p.protein_id)}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-2">
                  <span className="text-xl">{getCategoryIcon(p.category)}</span>
                  <Badge variant="muted">{p.length} aa</Badge>
                </div>
                <h3 className="font-semibold text-sm text-secondary group-hover:text-primary transition-colors">{p.protein_name}</h3>
                <p className="text-xs text-gray-400 italic">{p.organism}</p>
                <p className="text-xs text-gray-400 mt-1.5 line-clamp-2 leading-relaxed">{p.description}</p>
                <div className="flex flex-wrap gap-1 mt-2.5">
                  <Badge variant="info" className="text-[10px]">{p.uniprot_id}</Badge>
                  <Badge variant="success" className="text-[10px]">PDB:{p.pdb_id}</Badge>
                  <Badge variant="purple" className="text-[10px]">{getCategoryLabel(p.category)}</Badge>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}


// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
//  SECTION: HISTORY
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
function HistorySection({ entries, openInVisor, goToRadar }: {
  entries: HistoryEntry[];
  openInVisor: (id: string) => void;
  goToRadar: (id: string) => void;
}) {
  return (
    <div className="p-6 animate-slide-up">
      <h2 className="text-xl font-bold text-secondary mb-2">Historial de trabajos</h2>
      <p className="text-sm text-gray-500 mb-5">Todos tus jobs enviados en esta sesion — datos almacenados localmente</p>

      {entries.length === 0 ? (
        <div className="text-center py-20">
          <div className="w-16 h-16 rounded-2xl bg-gray-100 flex items-center justify-center mx-auto mb-4">
            <History className="w-8 h-8 text-gray-300" />
          </div>
          <p className="font-medium text-gray-500">Sin historial</p>
          <p className="text-sm text-gray-400 mt-1">Los trabajos que envies apareceran aqui</p>
        </div>
      ) : (
        <div className="space-y-2">
          {entries.map((entry) => (
            <Card key={entry.job_id}
              className="hover:border-primary/30 hover:shadow-md transition-all cursor-pointer"
              onClick={() => entry.status === 'COMPLETED' ? openInVisor(entry.job_id) : goToRadar(entry.job_id)}>
              <CardContent className="p-4 flex items-center gap-3">
                <StatusIcon status={entry.status} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-secondary truncate">{entry.protein_name || entry.fasta_filename}</p>
                  <p className="text-[11px] text-gray-400 font-mono truncate">{entry.job_id}</p>
                </div>
                <div className="text-right shrink-0">
                  <StatusBadge status={entry.status} />
                  <p className="text-[11px] text-gray-400 mt-1">{new Date(entry.submitted_at).toLocaleString('es-ES')}</p>
                </div>
                <ArrowRight className="w-4 h-4 text-gray-300 shrink-0" />
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}


// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
//  SHARED COMPONENTS
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
function StatusIcon({ status, size = 'sm' }: { status: string; size?: 'sm' | 'lg' }) {
  const s = size === 'lg' ? 'w-8 h-8' : 'w-4 h-4';
  if (status === 'COMPLETED') return <CheckCircle2 className={`${s} text-green-500`} />;
  if (status === 'FAILED') return <XCircle className={`${s} text-red-500`} />;
  if (status === 'RUNNING') return <Loader2 className={`${s} text-primary animate-spin`} />;
  return <Clock className={`${s} text-amber-500`} />;
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; variant: 'success' | 'danger' | 'info' | 'warning' }> = {
    COMPLETED: { label: 'Completado', variant: 'success' },
    FAILED: { label: 'Error', variant: 'danger' },
    RUNNING: { label: 'Ejecutando', variant: 'info' },
    PENDING: { label: 'En cola', variant: 'warning' },
    CANCELLED: { label: 'Cancelado', variant: 'danger' },
  };
  const m = map[status] || { label: status, variant: 'warning' as const };
  return <Badge variant={m.variant}>{m.label}</Badge>;
}

function MetricRow({ icon: Icon, label, value, sub, color }: { icon: any; label: string; value: string; sub?: string; color: string }) {
  const dotColor = color === 'green' ? 'bg-green-500' : color === 'yellow' ? 'bg-amber-500' : 'bg-red-500';
  return (
    <div className="flex items-center gap-3 py-1">
      <Icon className="w-4 h-4 text-gray-400 shrink-0" />
      <div className="flex-1">
        <p className="text-xs text-gray-600">{label}</p>
      </div>
      <span className={`w-2.5 h-2.5 rounded-full ${dotColor} shadow-sm`} />
      <div className="text-right">
        <p className="text-xs font-semibold text-secondary">{value}</p>
        {sub && <p className="text-[10px] text-gray-400 capitalize">{sub}</p>}
      </div>
    </div>
  );
}
