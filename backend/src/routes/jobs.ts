import { Router } from 'express';

const router = Router();

// GET /api/jobs/:id/status
router.get('/:id/status', (req, res) => {
  const { id } = req.params;
  res.json({
    job_id: id,
    status: 'COMPLETED',
    created_at: new Date().toISOString(),
    started_at: new Date().toISOString(),
    completed_at: new Date().toISOString(),
    gpus: 1,
    cpus: 4,
    memory_gb: 16,
    max_runtime_seconds: 3600,
    fasta_filename: 'sequence.fasta',
    error_message: null,
  });
});

// GET /api/jobs/:id/outputs
router.get('/:id/outputs', (req, res) => {
  const { id } = req.params;
  const length = 50;
  const plddt = Array.from({ length }, () => 60 + Math.random() * 35);
  const pae = Array.from({ length }, () =>
    Array.from({ length }, () => Math.random() * 15)
  );

  res.json({
    job_id: id,
    status: 'COMPLETED',
    protein_metadata: {
      identified_protein: 'Mock Protein',
      uniprot_id: 'P00000',
      pdb_id: '0000',
      protein_name: 'Proteína de ejemplo',
      organism: 'Homo sapiens',
      description: 'Estructura predicha (mock temporal)',
      data_source: 'mock',
    },
    structural_data: {
      pdb_file: '',
      cif_file: '',
      confidence: {
        plddt_per_residue: plddt,
        plddt_mean: plddt.reduce((a, b) => a + b, 0) / length,
        plddt_histogram: {
          very_high: Math.round(length * 0.3),
          high: Math.round(length * 0.4),
          medium: Math.round(length * 0.2),
          low: Math.round(length * 0.1),
        },
        pae_matrix: pae,
        mean_pae: 5.2,
      },
    },
    biological_data: {
      solubility_score: 0.72,
      solubility_prediction: 'Soluble',
      instability_index: 32.5,
      stability_status: 'Stable',
      toxicity_alerts: [],
      allergenicity_alerts: [],
      secondary_structure_prediction: {
        helix_percent: 35,
        strand_percent: 25,
        coil_percent: 40,
      },
    },
  });
});

// GET /api/jobs/:id/accounting
router.get('/:id/accounting', (req, res) => {
  const { id } = req.params;
  res.json({
    job_id: id,
    status: 'COMPLETED',
    accounting: {
      cpu_hours: 0.45,
      gpu_hours: 0.12,
      memory_gb_hours: 2.1,
      total_wall_time_seconds: 267,
      cpu_efficiency_percent: 87,
      memory_efficiency_percent: 65,
      gpu_efficiency_percent: 92,
    },
    sequence_properties: {
      length: 50,
      molecular_weight_kda: 5.5,
      positive_charges: 6,
      negative_charges: 5,
      cysteine_residues: 2,
      aromatic_residues: 4,
    },
    logs: 'Job completed successfully.\nAll stages passed.',
  });
});

export const jobsRouter = router;
