export interface JobSubmitRequest {
  fasta_sequence: string;
  fasta_filename: string;
  gpus?: number;
  cpus?: number;
  memory_gb?: number;
  max_runtime_seconds?: number;
}

export interface JobSubmitResponse {
  job_id: string;
  status: string;
  message: string;
}

export type JobStatus = 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'CANCELLED';

export interface JobStatusResponse {
  job_id: string;
  status: JobStatus;
  created_at: string;
  started_at: string | null;
  completed_at: string | null;
  gpus: number;
  cpus: number;
  memory_gb: number;
  max_runtime_seconds: number;
  fasta_filename: string;
  error_message: string | null;
}

export interface ProteinMetadata {
  identified_protein: string;
  uniprot_id: string;
  pdb_id: string;
  protein_name: string;
  organism: string;
  description: string;
  data_source: string;
}

export interface PlddtHistogram {
  very_high: number;
  high: number;
  medium: number;
  low: number;
}

export interface Confidence {
  plddt_per_residue: number[];
  plddt_mean: number;
  plddt_histogram: PlddtHistogram;
  pae_matrix: number[][];
  mean_pae: number;
}

export interface StructuralData {
  pdb_file: string;
  cif_file: string;
  confidence: Confidence;
}

export interface SecondaryStructure {
  helix_percent: number;
  strand_percent: number;
  coil_percent: number;
}

export interface BiologicalData {
  solubility_score: number;
  solubility_prediction: string;
  instability_index: number;
  stability_status: string;
  toxicity_alerts: string[];
  allergenicity_alerts: string[];
  secondary_structure_prediction: SecondaryStructure;
}

export interface JobOutputsResponse {
  job_id: string;
  status: string;
  protein_metadata: ProteinMetadata | null;
  structural_data: StructuralData;
  biological_data: BiologicalData;
}

export interface AccountingData {
  cpu_hours: number;
  gpu_hours: number;
  memory_gb_hours: number;
  total_wall_time_seconds: number;
  cpu_efficiency_percent: number;
  memory_efficiency_percent: number;
  gpu_efficiency_percent: number;
}

export interface SequenceProperties {
  length: number;
  molecular_weight_kda: number;
  positive_charges: number;
  negative_charges: number;
  cysteine_residues: number;
  aromatic_residues: number;
}

export interface JobAccountingResponse {
  job_id: string;
  status: string;
  accounting: AccountingData;
  sequence_properties: SequenceProperties;
  logs: string;
}

export interface CatalogProtein {
  protein_id: string;
  protein_name: string;
  uniprot_id: string;
  pdb_id: string;
  length: number;
  category: string;
  organism: string;
  description: string;
  tags: string[];
  fasta_ready?: string;
}

export interface ProteinDetail extends CatalogProtein {
  fasta_ready: string;
  sequence: string;
}

export interface SampleProtein {
  protein_id: string;
  protein_name: string;
  length: number;
  fasta_sequence: string;
}

export interface HistoryEntry {
  job_id: string;
  fasta_filename: string;
  submitted_at: string;
  status: JobStatus;
  protein_name?: string;
}

export interface ProteinOutputsResponse {
  structural_data: StructuralData;
  biological_data: BiologicalData;
}
