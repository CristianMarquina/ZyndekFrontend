import { useState, useRef, useCallback } from 'react';
import { Send, Bot, XCircle, Loader2 } from 'lucide-react';

const KNOWLEDGE_BASE: { keywords: string[]; response: string }[] = [
  { keywords: ['hola', 'hello', 'hi', 'buenas', 'saludos', 'hey'], response: '¡Hola! 👋 Soy el asistente IA de Protebio. Puedo explicarte métricas como pLDDT, PAE, guiarte por la plataforma o resolver dudas sobre proteínas. ¡Pregúntame lo que quieras!' },
  { keywords: ['fasta', 'secuencia', 'formato', 'aminoacido', 'aminoácido'], response: 'FASTA es el formato estándar para secuencias de proteínas. La primera línea empieza con ">" y contiene metadatos, seguida de la cadena de aminoácidos (20 letras posibles: A, C, D, E, F, G, H, I, K, L, M, N, P, Q, R, S, T, V, W, Y). Puedes pegar tu secuencia directamente o elegir una del Catálogo.' },
  { keywords: ['plddt', 'confianza', 'confidence', 'fiabilidad', 'fiable', 'color', 'azul', 'naranja'], response: 'pLDDT (predicted Local Distance Difference Test) mide la confianza por residuo (0-100). >90 = muy fiable (azul), 70-90 = bueno (celeste), 50-70 = bajo (amarillo), <50 = desordenado (naranja). En el visor 3D los colores reflejan estos rangos.' },
  { keywords: ['pae', 'heatmap', 'mapa', 'error', 'alineacion', 'alineación', 'dominios'], response: 'PAE (Predicted Aligned Error) muestra el error esperado entre pares de residuos. Azul oscuro = error bajo. Los bloques azules en la diagonal indican dominios bien definidos; fuera de la diagonal, dominios que interactúan. Zonas cálidas = flexibilidad entre dominios.' },
  { keywords: ['alphafold', 'prediccion', 'predicción', 'como funciona', 'cómo funciona', 'ia', 'inteligencia artificial', 'red neuronal'], response: 'AlphaFold2 (DeepMind) predice la estructura 3D de proteínas: 1) MSA — busca homólogos, 2) Evoformer — analiza co-evolución, 3) Structure Module — genera coordenadas 3D, 4) Recycling — refina iterativamente. Protebio lo ejecuta en GPUs NVIDIA A100 del CESGA FinisTerrae III.' },
  { keywords: ['slurm', 'cola', 'queue', 'supercomputador', 'cesga', 'gpu', 'hpc', 'recurso'], response: 'CESGA FinisTerrae III usa Slurm para gestionar colas. Tu job entra como PENDING, se asigna a una GPU A100, pasa a RUNNING y al terminar a COMPLETED. Puedes ver el consumo de CPU-hours, GPU-hours y memoria en la sección Radar.' },
  { keywords: ['pdb', 'mmcif', 'cif', 'descarga', 'descargar', 'archivo', 'fichero'], response: 'Formatos disponibles: PDB (coordenadas 3D, compatible con PyMOL/Chimera), mmCIF (moderno, para estructuras grandes), JSON confianza (pLDDT/PAE para análisis), y Logs (salida del supercomputador).' },
  { keywords: ['toxicidad', 'toxico', 'tóxico', 'solubilidad', 'soluble', 'estabilidad', 'estable', 'biologico', 'biológico'], response: 'Métricas biológicas: Solubilidad (0-100, probabilidad de ser soluble), Índice de inestabilidad (<40 = estable), Toxicidad (alertas por motivos tóxicos conocidos), Alergenicidad (epitopos alergénicos), Estructura secundaria (% hélices α, láminas β y coils).' },
  { keywords: ['preset', 'modo', 'rapido', 'rápido', 'estandar', 'estándar', 'precision', 'precisión', 'calidad', 'configurar'], response: 'Modos: ⚡ Vista rápida (1 GPU, ~minutos), 🧪 Estándar (1 GPU, equilibrio velocidad/calidad), ✨ Alta precisión (2 GPUs, máxima calidad). Para proteínas <200 residuos, "Vista rápida" suele bastar.' },
  { keywords: ['resultado', 'interpretar', 'analizar', 'analisis', 'análisis', 'que significa', 'qué significa', 'entender'], response: 'Revisa: 1) Visor 3D coloreado por pLDDT, 2) pLDDT medio (>80 bueno, >90 excelente), 3) Gráfico pLDDT por residuo, 4) Heatmap PAE para dominios, 5) Panel biológico. Regiones con pLDDT <50 son probablemente desordenadas.' },
  { keywords: ['ayuda', 'help', 'que puedo', 'qué puedo', 'funciones', 'usar', 'empezar', 'tutorial'], response: 'Secciones: 📝 Ingesta (pega FASTA o elige del catálogo), 📡 Radar (monitorea jobs), 👁️ Visor (estructura 3D + métricas), 🔬 Comparar (lado a lado), 📚 Catálogo (proteínas reales), 📜 Historial. ¡Pregúntame sobre cualquier concepto!' },
  { keywords: ['gracias', 'thanks', 'genial', 'perfecto', 'ok', 'vale', 'entendido'], response: '¡De nada! Si tienes más dudas sobre tus resultados o cualquier concepto de biología estructural, no dudes en preguntar.' },
];

function getAIResponse(input: string): string {
  const lower = input.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  for (const entry of KNOWLEDGE_BASE) {
    for (const keyword of entry.keywords) {
      const normalized = keyword.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      if (lower.includes(normalized)) return entry.response;
    }
  }
  return 'Puedo ayudarte con: FASTA, pLDDT, PAE, AlphaFold2, presets, resultados, descargas, HPC y métricas biológicas. Escribe una pregunta sobre alguno de estos temas.';
}

export default function AiChat() {
  const [query, setQuery] = useState('');
  const [answer, setAnswer] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const ask = useCallback(() => {
    if (!query.trim() || loading) return;
    setLoading(true);
    setAnswer(null);
    const response = getAIResponse(query.trim());
    setTimeout(() => {
      setAnswer(response);
      setLoading(false);
    }, 300 + Math.random() * 400);
  }, [query, loading]);

  return (
    <div className="space-y-2">
      <div className="relative">
        <textarea
          ref={inputRef}
          rows={2}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask(); } }}
          placeholder="Pregúntale a la IA al respecto..."
          className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs leading-relaxed outline-none resize-none placeholder:text-gray-400 focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 transition-all pr-9"
        />
        <button
          onClick={ask}
          disabled={!query.trim() || loading}
          className="absolute right-2 bottom-2 w-6 h-6 rounded-md bg-blue-600 text-white flex items-center justify-center hover:bg-blue-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Send className="w-3 h-3" />}
        </button>
      </div>

      {answer && (
        <div className="flex items-start gap-2 p-3 bg-blue-50/60 border border-blue-100 rounded-lg">
          <Bot className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
          <p className="text-xs text-gray-700 leading-relaxed flex-1">{answer}</p>
          <button onClick={() => setAnswer(null)} className="text-gray-400 hover:text-gray-600 shrink-0">
            <XCircle className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
