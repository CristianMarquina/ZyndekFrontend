//import { API_BASE_URL } from './config';
import { auth } from '../firebase';
import { API_BASE_URL, CESGA_API_URL } from './config';
import type {
  JobSubmitRequest,
  JobSubmitResponse,
  JobStatusResponse,
  JobOutputsResponse,
  JobAccountingResponse,
  CatalogProtein,
  ProteinDetail,
  SampleProtein,
} from '../types';

async function getToken(): Promise<string | null> {
  const user = auth.currentUser;
  if (!user) return null;
  return user.getIdToken();
}

async function fetchApi<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const token = await getToken();

  const res = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options?.headers,
    },
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(error.detail || error.error || `Error ${res.status}`);
  }

  return res.json();
}

// Submit → backend → Zyndek (requires auth)
// Fetch directo a la API CESGA (proteínas)
async function fetchCesga<T>(endpoint: string): Promise<T> {
  const res = await fetch(`${CESGA_API_URL}${endpoint}`);

  if (!res.ok) {
    const error = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(error.detail || `Error ${res.status}`);
  }

  return res.json();
}

// Submit → backend → Zyndek
export async function submitJob(data: JobSubmitRequest): Promise<JobSubmitResponse> {
  return fetchApi<JobSubmitResponse>('/predict', {
    method: 'POST',
    body: JSON.stringify({ fasta_sequence: data.fasta_sequence, config_id: data.config_id }),
  });
}

export async function getJobStatus(jobId: string): Promise<JobStatusResponse> {
  return fetchApi<JobStatusResponse>(`/jobs/${jobId}/status`);
}

export async function getJobOutputs(jobId: string): Promise<JobOutputsResponse> {
  return fetchApi<JobOutputsResponse>(`/jobs/${jobId}/outputs`);
}

export async function getJobAccounting(jobId: string): Promise<JobAccountingResponse> {
  return fetchApi<JobAccountingResponse>(`/jobs/${jobId}/accounting`);
}

// Jobs list from Firestore
export async function getJobs(): Promise<{ job_id: string; fasta_filename: string; submitted_at: string; status: string; protein_name: string | null }[]> {
  return fetchApi('/jobs/');
}

// Proteins — directo a API CESGA pública
export async function getProteins(params?: {
  category?: string;
  search?: string;
  min_length?: number;
  max_length?: number;
}): Promise<CatalogProtein[]> {
  const query = new URLSearchParams();
  if (params?.category) query.set('category', params.category);
  if (params?.search) query.set('search', params.search);
  if (params?.min_length) query.set('min_length', String(params.min_length));
  if (params?.max_length) query.set('max_length', String(params.max_length));
  const qs = query.toString();
  return fetchCesga<CatalogProtein[]>(`/proteins/${qs ? `?${qs}` : ''}`);
}

export async function getProteinDetail(proteinId: string): Promise<ProteinDetail> {
  return fetchCesga<ProteinDetail>(`/proteins/${proteinId}`);
}

export async function getProteinSamples(): Promise<SampleProtein[]> {
  return fetchCesga<SampleProtein[]>('/proteins/samples');
}

export async function checkHealth(): Promise<{ status: string }> {
  return fetchCesga<{ status: string }>('/health');
}
