import { Router } from 'express';

const router = Router();

const MOCK_PROTEINS = [
  {
    protein_id: 'prot-001',
    protein_name: 'Insulina humana',
    uniprot_id: 'P01308',
    pdb_id: '4INS',
    length: 110,
    category: 'hormone',
    organism: 'Homo sapiens',
    description: 'Hormona peptídica producida por las células beta del páncreas.',
    tags: ['hormona', 'metabolismo', 'diabetes'],
    fasta_ready: '>sp|P01308|INS_HUMAN\nMALWMRLLPLLALLALWGPDPAAAFVNQHLCGSHLVEALYLVCGERGFFYTPKT',
  },
  {
    protein_id: 'prot-002',
    protein_name: 'Hemoglobina subunidad alfa',
    uniprot_id: 'P69905',
    pdb_id: '1HHO',
    length: 142,
    category: 'transport',
    organism: 'Homo sapiens',
    description: 'Proteína de transporte de oxígeno en eritrocitos.',
    tags: ['transporte', 'oxígeno', 'sangre'],
    fasta_ready: '>sp|P69905|HBA_HUMAN\nMVLSPADKTNVKAAWGKVGAHAGEYGAEALERMFLSFPTTKTYFPHFDLSH',
  },
  {
    protein_id: 'prot-003',
    protein_name: 'Lisozima',
    uniprot_id: 'P61626',
    pdb_id: '1LZ1',
    length: 148,
    category: 'enzyme',
    organism: 'Homo sapiens',
    description: 'Enzima antimicrobiana presente en secreciones corporales.',
    tags: ['enzima', 'inmunidad', 'antimicrobiano'],
    fasta_ready: '>sp|P61626|LYSC_HUMAN\nMKALIVLGLVLLSVTVQGKVFERCELARTLKRLGMDGYRGISLANWMCLAKWES',
  },
  {
    protein_id: 'prot-004',
    protein_name: 'Ubiquitina',
    uniprot_id: 'P0CG48',
    pdb_id: '1UBQ',
    length: 76,
    category: 'regulatory',
    organism: 'Homo sapiens',
    description: 'Proteína reguladora que marca otras proteínas para degradación.',
    tags: ['regulación', 'proteólisis', 'señalización'],
    fasta_ready: '>sp|P0CG48|UBC_HUMAN\nMQIFVKTLTGKTITLEVEPSDTIENVKAKIQDKEGIPPDQQRLIFAGKQLEDGR',
  },
  {
    protein_id: 'prot-005',
    protein_name: 'Colágeno tipo I alfa 1',
    uniprot_id: 'P02452',
    pdb_id: '1CAG',
    length: 1464,
    category: 'structural',
    organism: 'Homo sapiens',
    description: 'Principal proteína estructural del tejido conectivo.',
    tags: ['estructural', 'colágeno', 'tejido conectivo'],
    fasta_ready: '>sp|P02452|CO1A1_HUMAN\nMFSFVDLRLLLLLAATALLTHGQEEGQVEGQDEDIPPITCVQNGLRYHDRDVWKP',
  },
  {
    protein_id: 'prot-006',
    protein_name: 'Proteína verde fluorescente (GFP)',
    uniprot_id: 'P42212',
    pdb_id: '1EMA',
    length: 238,
    category: 'reporter',
    organism: 'Aequorea victoria',
    description: 'Proteína bioluminiscente ampliamente usada como marcador.',
    tags: ['fluorescente', 'reportero', 'bioluminiscencia'],
    fasta_ready: '>sp|P42212|GFP_AEQVI\nMSKGEELFTGVVPILVELDGDVNGHKFSVSGEGEGDATYGKLTLKFICTTGKLP',
  },
];

// GET /api/proteins/samples
router.get('/samples', (_req, res) => {
  const samples = MOCK_PROTEINS.slice(0, 4).map((p) => ({
    protein_id: p.protein_id,
    protein_name: p.protein_name,
    length: p.length,
    fasta_sequence: p.fasta_ready,
  }));
  res.json(samples);
});

// GET /api/proteins/:id
router.get('/:id', (req, res) => {
  const protein = MOCK_PROTEINS.find((p) => p.protein_id === req.params.id);
  if (!protein) {
    return res.status(404).json({ detail: 'Protein not found' });
  }
  res.json({
    ...protein,
    sequence: protein.fasta_ready.split('\n').slice(1).join(''),
  });
});

// GET /api/proteins/
router.get('/', (req, res) => {
  let results = [...MOCK_PROTEINS];
  const { category, search, min_length, max_length } = req.query;

  if (category) {
    results = results.filter((p) => p.category === category);
  }
  if (search) {
    const q = (search as string).toLowerCase();
    results = results.filter(
      (p) =>
        p.protein_name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q))
    );
  }
  if (min_length) {
    results = results.filter((p) => p.length >= Number(min_length));
  }
  if (max_length) {
    results = results.filter((p) => p.length <= Number(max_length));
  }

  res.json(results);
});

export const proteinsRouter = router;
