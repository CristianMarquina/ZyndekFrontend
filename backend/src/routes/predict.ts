import { Router, Request, Response } from 'express';
import { submitPrediction } from '../services/zyndek';

export const predictRouter = Router();

/**
 * POST /api/predict
 * Body: { fasta_sequence: string }
 * Forwards the FASTA sequence to Zyndek API. NO escribe en Firebase (solo lectura).
 */
predictRouter.post('/', async (req: Request, res: Response) => {
  try {
    const { fasta_sequence } = req.body;

    if (!fasta_sequence || typeof fasta_sequence !== 'string') {
      res.status(400).json({ error: 'fasta_sequence is required and must be a string' });
      return;
    }

    if (!fasta_sequence.startsWith('>')) {
      res.status(400).json({ error: 'FASTA sequence must start with ">"' });
      return;
    }

    const result = await submitPrediction(fasta_sequence);

    res.json({
      success: true,
      job_id: result.job_id,
      message: result.message,
    });
  } catch (err: any) {
    console.error('[predict] Error:', err.message);
    res.status(502).json({
      error: 'Failed to submit prediction to Zyndek API',
      detail: err.message,
    });
  }
});
