import type { HistoryEntry } from '../types';

const STORAGE_KEY = 'localfold_history';

export function getHistory(): HistoryEntry[] {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

export function addToHistory(entry: HistoryEntry): void {
  const history = getHistory();
  history.unshift(entry);
  if (history.length > 50) history.pop();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
}

export function updateHistoryStatus(jobId: string, status: HistoryEntry['status'], proteinName?: string): void {
  const history = getHistory();
  const idx = history.findIndex((h) => h.job_id === jobId);
  if (idx !== -1) {
    history[idx].status = status;
    if (proteinName) history[idx].protein_name = proteinName;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  }
}

export function clearHistory(): void {
  localStorage.removeItem(STORAGE_KEY);
}

export function validateFasta(input: string): { valid: boolean; error?: string } {
  const trimmed = input.trim();
  if (!trimmed) return { valid: false, error: 'Introduce una secuencia FASTA' };
  if (!trimmed.startsWith('>')) return { valid: false, error: 'La secuencia FASTA debe empezar con ">"' };

  const lines = trimmed.split('\n');
  if (lines.length < 2) return { valid: false, error: 'Falta la secuencia después del header' };

  const sequence = lines
    .slice(1)
    .join('')
    .replace(/\s/g, '');

  if (sequence.length === 0) return { valid: false, error: 'La secuencia está vacía' };

  const validAA = /^[ACDEFGHIKLMNPQRSTVWY]+$/i;
  if (!validAA.test(sequence)) {
    return { valid: false, error: 'La secuencia contiene caracteres no válidos (solo aminoácidos A-Y)' };
  }

  if (sequence.length > 100000) {
    return { valid: false, error: 'Secuencia demasiado larga (máx 100,000 caracteres)' };
  }

  return { valid: true };
}

export function getPlddtColor(value: number): string {
  if (value > 90) return '#0053d6';
  if (value > 70) return '#65cbf3';
  if (value > 50) return '#ffdb13';
  return '#ff7d45';
}

export function getPlddtLabel(value: number): string {
  if (value > 90) return 'Muy alta';
  if (value > 70) return 'Alta';
  if (value > 50) return 'Media';
  return 'Baja';
}

export function getCategoryIcon(category: string): string {
  const icons: Record<string, string> = {
    enzyme: '⚗️',
    transport: '🚛',
    signaling: '📡',
    immune: '🛡️',
    hormone: '💉',
    reporter: '💡',
    structural: '🏗️',
    oncology: '🔬',
    'dna-replication': '🧬',
  };
  return icons[category] || '🧪';
}

export function getCategoryLabel(category: string): string {
  const labels: Record<string, string> = {
    enzyme: 'Enzima',
    transport: 'Transporte',
    signaling: 'Señalización',
    immune: 'Inmune',
    hormone: 'Hormona',
    reporter: 'Reporter',
    structural: 'Estructural',
    oncology: 'Oncología',
    'dna-replication': 'Replicación ADN',
  };
  return labels[category] || category;
}
