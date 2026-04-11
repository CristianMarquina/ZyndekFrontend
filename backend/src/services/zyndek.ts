const ZYNDEK_API_URL = process.env.ZYNDEK_API_URL;

if (!ZYNDEK_API_URL) {
  throw new Error('ZYNDEK_API_URL is not defined in .env');
}

export interface PredictRequest {
  fasta_sequence: string;
}

export interface PredictResponse {
  message: string;
  job_id: string;
}

/**
 * Submit a FASTA sequence to the Zyndek API for structure prediction.
 */
export async function submitPrediction(fastaSequence: string): Promise<PredictResponse> {
  const res = await fetch(ZYNDEK_API_URL as string, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fasta_sequence: fastaSequence }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Zyndek API error ${res.status}: ${body}`);
  }

  return res.json() as Promise<PredictResponse>;
}
