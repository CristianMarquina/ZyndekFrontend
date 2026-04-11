import { useState, useRef, useEffect } from 'react';
import { MessageCircle, X, Send, Sparkles, Bot, User, ChevronDown } from 'lucide-react';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

const KNOWLEDGE_BASE: { keywords: string[]; response: string }[] = [
  {
    keywords: ['hola', 'hello', 'hi', 'buenas', 'saludos', 'hey'],
    response: '¡Hola! 👋 Soy el asistente IA de **LocalFold**. Puedo ayudarte a entender tus resultados de predicción de proteínas, explicar métricas como pLDDT y PAE, o guiarte por la plataforma. ¿En qué te puedo ayudar?',
  },
  {
    keywords: ['fasta', 'secuencia', 'formato', 'aminoacido', 'aminoácido'],
    response: '**FASTA** es el formato estándar para representar secuencias de proteínas:\n\n```\n>nombre_proteina\nMKTAYIAKQRQISFVKS...\n```\n\n- La primera línea empieza con `>` y contiene metadatos\n- Las líneas siguientes son la cadena de **aminoácidos** (20 letras posibles: A, C, D, E, F, G, H, I, K, L, M, N, P, Q, R, S, T, V, W, Y)\n\n💡 **Tip**: Puedes pegar tu secuencia directamente o seleccionar una del **Catálogo** con 22 proteínas reales.',
  },
  {
    keywords: ['plddt', 'confianza', 'confidence', 'fiabilidad', 'fiable', 'color', 'azul', 'naranja'],
    response: '**pLDDT** (predicted Local Distance Difference Test) es la métrica de confianza por residuo:\n\n🔵 **Muy alta (>90)**: Estructura muy fiable, posiciones atómicas precisas\n🩵 **Alta (70-90)**: Pliegue general correcto\n🟡 **Media (50-70)**: Baja confianza, posible desorden\n🟠 **Baja (<50)**: Región desordenada o intrínsecamente flexible\n\n💡 En el **visor 3D**, los colores de la estructura corresponden directamente a estos rangos. Las regiones azules son de confianza, las naranjas deben interpretarse con cuidado.',
  },
  {
    keywords: ['pae', 'heatmap', 'mapa', 'error', 'alineacion', 'alineación', 'dominios'],
    response: '**PAE** (Predicted Aligned Error) es un mapa de calor que muestra el error esperado entre pares de residuos:\n\n🟦 **Azul oscuro**: Error bajo → residuos con posición relativa bien definida\n🟧 **Naranja/Rojo**: Error alto → poca certeza sobre la posición relativa\n\n**¿Cómo interpretarlo?**\n- Los **bloques azules** en la diagonal indican dominios bien definidos\n- Los bloques azules **fuera** de la diagonal muestran dominios que interactúan\n- Las zonas cálidas entre bloques sugieren **flexibilidad** entre dominios\n\n💡 Si ves bloques azules separados, tu proteína probablemente tiene **múltiples dominios**.',
  },
  {
    keywords: ['alphafold', 'prediccion', 'predicción', 'como funciona', 'cómo funciona', 'ia', 'inteligencia artificial', 'red neuronal'],
    response: '**AlphaFold2** es una red neuronal de DeepMind que predice la estructura 3D de proteínas:\n\n1️⃣ **MSA** (Multiple Sequence Alignment): Busca proteínas similares en bases de datos evolutivas\n2️⃣ **Evoformer**: Analiza patrones de co-evolución entre residuos\n3️⃣ **Structure Module**: Genera coordenadas 3D atómicas\n4️⃣ **Recycling**: Refina la predicción iterativamente\n\n🏆 En 2020 resolvió el problema del plegado de proteínas con precisión experimental.\n\n💡 LocalFold ejecuta AlphaFold2 en las **GPUs NVIDIA A100** del supercomputador CESGA FinisTerrae III.',
  },
  {
    keywords: ['slurm', 'cola', 'queue', 'supercomputador', 'cesga', 'gpu', 'hpc', 'recurso'],
    response: '**CESGA FinisTerrae III** es el supercomputador donde se ejecutan las predicciones:\n\n⚙️ **Slurm** es el gestor de colas que asigna recursos:\n- Cuando envías un job, entra en la cola (estado **PENDING**)\n- Slurm asigna un nodo con **GPU NVIDIA A100** cuando hay disponibilidad\n- Tu job pasa a estado **RUNNING** mientras se ejecuta AlphaFold2\n- Al terminar pasa a **COMPLETED** con los resultados\n\n📊 **Contabilidad HPC**: Cada predicción consume CPU-hours, GPU-hours y memoria. Puedes ver el consumo en la sección **Radar**.\n\n💡 El modo "Vista rápida" usa menos recursos y termina antes. "Alta precisión" usa 2 GPUs para máxima calidad.',
  },
  {
    keywords: ['pdb', 'mmcif', 'cif', 'descarga', 'descargar', 'archivo', 'fichero', 'formato'],
    response: '**Formatos de descarga** disponibles en el Visor:\n\n📄 **PDB**: Formato clásico con coordenadas atómicas 3D. Compatible con PyMOL, Chimera, VMD.\n📄 **mmCIF**: Formato moderno, mejor para estructuras grandes. Estándar actual del PDB.\n📊 **JSON confianza**: Datos de pLDDT por residuo, PAE y histograma para análisis custom.\n📋 **Logs**: Salida completa del supercomputador (tiempos, recursos, errores).\n\n💡 Para publicaciones, descarga el **PDB** y visualiza en PyMOL. Los datos de confianza en **JSON** son útiles para scripts de análisis.',
  },
  {
    keywords: ['toxicidad', 'toxico', 'tóxico', 'solubilidad', 'soluble', 'estabilidad', 'estable', 'biologico', 'biológico'],
    response: '**Métricas biológicas** de tu proteína:\n\n💧 **Solubilidad** (0-100): Probabilidad de que sea soluble en agua. Score alto = más fácil de producir en laboratorio.\n\n📈 **Índice de inestabilidad**: <40 = estable, >40 = potencialmente inestable in vitro.\n\n⚠️ **Toxicidad**: Alertas basadas en motivos tóxicos conocidos. Sin alertas = seguro para la mayoría de aplicaciones.\n\n🛡️ **Alergenicidad**: Detección de epitopos alergénicos conocidos.\n\n🧬 **Estructura secundaria**: % de hélices α, láminas β y coils. Las hélices (rojo) dan estabilidad, las láminas (azul) forman hojas β.',
  },
  {
    keywords: ['preset', 'modo', 'rapido', 'rápido', 'estandar', 'estándar', 'precision', 'precisión', 'calidad', 'configurar'],
    response: '**Modos de predicción** disponibles:\n\n⚡ **Vista rápida**: 1 GPU, 4 CPUs, 16GB RAM. Resultado en ~minutos. Ideal para un primer vistazo.\n\n🧪 **Estándar** (recomendado): 1 GPU, 8 CPUs, 32GB RAM. Balance entre velocidad y calidad.\n\n✨ **Alta precisión**: 2 GPUs, 16 CPUs, 64GB RAM. Máxima calidad para publicaciones.\n\n💡 Para proteínas pequeñas (<200 residuos), "Vista rápida" suele ser suficiente. Para proteínas complejas o publicaciones, usa "Alta precisión".',
  },
  {
    keywords: ['resultado', 'interpretar', 'analizar', 'analisis', 'análisis', 'que significa', 'qué significa', 'entender'],
    response: '**Cómo interpretar tus resultados:**\n\n1️⃣ **Visor 3D**: La estructura coloreada por pLDDT. Regiones azules = confianza alta.\n\n2️⃣ **pLDDT medio**: Score global. >80 = buena predicción, >90 = excelente.\n\n3️⃣ **Gráfico pLDDT por residuo**: Identifica qué regiones son fiables y cuáles no.\n\n4️⃣ **Heatmap PAE**: Identifica dominios y su relación espacial.\n\n5️⃣ **Panel biológico**: Solubilidad, estabilidad, toxicidad para evaluar la proteína.\n\n⚠️ **Importante**: Las regiones con pLDDT <50 (naranja) son probablemente desordenadas. No uses esas coordenadas para docking o diseño de fármacos.',
  },
  {
    keywords: ['ayuda', 'help', 'que puedo', 'qué puedo', 'funciones', 'usar', 'empezar', 'tutorial'],
    response: '**Guía rápida de LocalFold:**\n\n📝 **Ingesta**: Pega tu secuencia FASTA o elige del catálogo. Selecciona un preset y envía.\n\n📡 **Radar**: Monitorea el progreso de tu predicción en tiempo real. Verás el pipeline de ejecución paso a paso.\n\n👁️ **Visor**: Explora la estructura 3D, gráficos de confianza, datos biológicos y descarga archivos.\n\n📚 **Catálogo**: 22 proteínas reales listas para predecir con un click.\n\n📜 **Historial**: Todos tus trabajos anteriores.\n\n💡 **Pregúntame** sobre pLDDT, PAE, AlphaFold2 o cualquier término que no entiendas.',
  },
  {
    keywords: ['gracias', 'thanks', 'genial', 'perfecto', 'ok', 'vale', 'entendido'],
    response: '¡De nada! 😊 Si tienes más dudas sobre tus resultados o cualquier concepto de biología estructural, no dudes en preguntar. Estoy aquí para ayudarte a interpretar tus predicciones.',
  },
];

function getAIResponse(input: string): string {
  const lower = input.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  for (const entry of KNOWLEDGE_BASE) {
    for (const keyword of entry.keywords) {
      const normalizedKeyword = keyword.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      if (lower.includes(normalizedKeyword)) {
        return entry.response;
      }
    }
  }

  return 'Puedo ayudarte con temas como:\n\n• **FASTA** — formato de secuencias\n• **pLDDT** — métrica de confianza\n• **PAE** — mapa de error entre residuos\n• **AlphaFold2** — cómo funciona la predicción\n• **Presets** — modos de predicción\n• **Resultados** — cómo interpretar tu predicción\n• **Descarga** — formatos PDB, mmCIF, JSON\n• **HPC** — recursos del supercomputador\n\n💡 Escribe una pregunta sobre cualquiera de estos temas y te explico en detalle.';
}

export default function AiChat() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '0',
      role: 'assistant',
      content: '¡Hola! 👋 Soy el asistente IA de **LocalFold**. Puedo explicarte conceptos como pLDDT, PAE, o ayudarte a interpretar tus resultados. ¿En qué te puedo ayudar?',
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  useEffect(() => {
    if (isOpen) inputRef.current?.focus();
  }, [isOpen]);

  const sendMessage = () => {
    if (!input.trim() || isTyping) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input.trim(),
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    const response = getAIResponse(input.trim());

    setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: response,
          timestamp: new Date(),
        },
      ]);
      setIsTyping(false);
    }, 600 + Math.random() * 800);
  };

  const quickQuestions = [
    '¿Qué es pLDDT?',
    '¿Cómo interpreto el PAE?',
    '¿Qué modo uso?',
    'Ayuda',
  ];

  const formatMessage = (content: string) => {
    return content
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/`(.*?)`/g, '<code class="px-1 py-0.5 bg-gray-100 rounded text-xs font-mono">$1</code>')
      .replace(/\n/g, '<br/>');
  };

  return (
    <>
      {/* Floating button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full shadow-2xl flex items-center justify-center transition-all duration-300 ${
          isOpen
            ? 'bg-gray-700 hover:bg-gray-800 scale-90'
            : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 scale-100 hover:scale-110'
        }`}
      >
        {isOpen ? (
          <X className="w-6 h-6 text-white" />
        ) : (
          <div className="relative">
            <MessageCircle className="w-6 h-6 text-white" />
            <span className="absolute -top-1 -right-1 w-3 h-3 bg-green-400 rounded-full border-2 border-white animate-pulse" />
          </div>
        )}
      </button>

      {/* Chat panel */}
      {isOpen && (
        <div className="fixed bottom-24 right-6 z-50 w-96 max-h-[520px] bg-white rounded-2xl shadow-2xl border border-gray-200 flex flex-col overflow-hidden animate-slide-up">
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-4 flex items-center gap-3 shrink-0">
            <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div className="flex-1">
              <h3 className="text-white font-semibold text-sm">Asistente IA</h3>
              <p className="text-blue-200 text-[10px]">Powered by LocalFold · Explica tus resultados</p>
            </div>
            <button onClick={() => setIsOpen(false)} className="text-white/60 hover:text-white transition-colors">
              <ChevronDown className="w-5 h-5" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-auto p-4 space-y-4 min-h-0">
            {messages.map((msg) => (
              <div key={msg.id} className={`flex gap-2.5 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                  msg.role === 'assistant'
                    ? 'bg-gradient-to-br from-blue-100 to-indigo-100'
                    : 'bg-gray-100'
                }`}>
                  {msg.role === 'assistant' ? (
                    <Bot className="w-4 h-4 text-blue-600" />
                  ) : (
                    <User className="w-4 h-4 text-gray-500" />
                  )}
                </div>
                <div className={`max-w-[80%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed ${
                  msg.role === 'assistant'
                    ? 'bg-gray-50 text-gray-700 rounded-tl-sm'
                    : 'bg-blue-600 text-white rounded-tr-sm'
                }`}>
                  <div dangerouslySetInnerHTML={{ __html: formatMessage(msg.content) }} />
                </div>
              </div>
            ))}

            {isTyping && (
              <div className="flex gap-2.5">
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-100 to-indigo-100 flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4 text-blue-600" />
                </div>
                <div className="bg-gray-50 px-4 py-3 rounded-2xl rounded-tl-sm">
                  <div className="flex gap-1">
                    <span className="w-2 h-2 bg-gray-300 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-2 h-2 bg-gray-300 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-2 h-2 bg-gray-300 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick questions */}
          {messages.length <= 1 && (
            <div className="px-4 pb-2 flex flex-wrap gap-1.5">
              {quickQuestions.map((q) => (
                <button
                  key={q}
                  onClick={() => { setInput(q); setTimeout(() => { setInput(q); sendMessage(); }, 0); }}
                  className="px-3 py-1.5 bg-blue-50 text-blue-600 rounded-full text-[10px] font-medium hover:bg-blue-100 transition-colors border border-blue-100"
                >
                  {q}
                </button>
              ))}
            </div>
          )}

          {/* Input */}
          <div className="p-3 border-t border-gray-100 shrink-0">
            <div className="flex items-center gap-2 bg-gray-50 rounded-xl px-3 py-2 border border-gray-200 focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-500/20 transition-all">
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
                placeholder="Pregunta sobre proteínas..."
                className="flex-1 bg-transparent text-sm outline-none placeholder:text-gray-400"
              />
              <button
                onClick={sendMessage}
                disabled={!input.trim() || isTyping}
                className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center hover:bg-blue-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
