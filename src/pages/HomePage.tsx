import { Link } from 'react-router-dom';
import { Send, BookOpen, Eye, BarChart3, Shield, Cpu } from 'lucide-react';

const features = [
  {
    icon: Send,
    title: 'Envía tu secuencia',
    desc: 'Pega una secuencia FASTA o selecciona del catálogo de 22 proteínas.',
  },
  {
    icon: Eye,
    title: 'Seguimiento en tiempo real',
    desc: 'Observa cómo evoluciona tu predicción: cola, ejecución y resultados.',
  },
  {
    icon: BarChart3,
    title: 'Visualización 3D interactiva',
    desc: 'Explora la estructura con un visor molecular coloreado por confianza.',
  },
  {
    icon: Shield,
    title: 'Métricas de confianza',
    desc: 'pLDDT por residuo, heatmap PAE y análisis de dominios.',
  },
  {
    icon: BookOpen,
    title: 'Datos biológicos completos',
    desc: 'Solubilidad, toxicidad, estabilidad y estructura secundaria.',
  },
  {
    icon: Cpu,
    title: 'Contabilidad HPC',
    desc: 'Visualiza el coste computacional de cada predicción.',
  },
];

export default function HomePage() {
  return (
    <div>
      {/* Hero */}
      <section className="bg-gradient-to-br from-primary-light via-white to-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
          <div className="text-center max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-medium mb-6">
              🧬 Impacthón 2026 — CESGA Finis Terrae III
            </div>
            <h1 className="text-4xl sm:text-5xl font-bold text-secondary leading-tight">
              Democratizando el{' '}
              <span className="text-primary">plegamiento de proteínas</span>
            </h1>
            <p className="mt-6 text-lg text-gray-600 leading-relaxed">
              Un portal intuitivo que conecta a cualquier investigador con la potencia de un
              supercomputador. Predice estructuras proteicas con AlphaFold2 sin necesidad de
              conocimientos técnicos.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                to="/dashboard"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-primary text-white rounded-lg font-medium hover:bg-primary-dark transition-colors"
              >
                <Send className="w-4 h-4" />
                Predecir estructura
              </Link>
              <Link
                to="/catalog"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-white text-gray-700 rounded-lg font-medium border border-gray-300 hover:bg-gray-50 transition-colors"
              >
                <BookOpen className="w-4 h-4" />
                Explorar catálogo
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <h2 className="text-2xl font-bold text-center text-secondary mb-4">
          ¿Cómo funciona?
        </h2>
        <p className="text-center text-gray-500 mb-12 max-w-2xl mx-auto">
          Tres pasos sencillos para obtener la estructura 3D de cualquier proteína
        </p>

        <div className="grid md:grid-cols-3 gap-8">
          {[
            {
              step: '1',
              title: 'Pega tu secuencia',
              desc: 'Introduce una secuencia FASTA en el editor o selecciona una proteína del catálogo.',
            },
            {
              step: '2',
              title: 'Espera la predicción',
              desc: 'El sistema encola tu trabajo en el supercomputador y puedes seguir el progreso.',
            },
            {
              step: '3',
              title: 'Explora los resultados',
              desc: 'Visualiza la estructura 3D, métricas de confianza y datos biológicos.',
            },
          ].map((item) => (
            <div key={item.step} className="text-center">
              <div className="w-12 h-12 rounded-full bg-primary text-white flex items-center justify-center text-lg font-bold mx-auto mb-4">
                {item.step}
              </div>
              <h3 className="text-lg font-semibold text-secondary mb-2">{item.title}</h3>
              <p className="text-gray-500 text-sm">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="bg-white border-t border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
          <h2 className="text-2xl font-bold text-center text-secondary mb-12">
            Todo lo que necesitas en un solo lugar
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f) => (
              <div
                key={f.title}
                className="p-6 rounded-xl border border-gray-200 hover:border-primary/30 hover:shadow-sm transition-all"
              >
                <f.icon className="w-8 h-8 text-primary mb-3" />
                <h3 className="font-semibold text-secondary mb-1">{f.title}</h3>
                <p className="text-sm text-gray-500">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 text-center">
        <div className="bg-gradient-to-r from-primary to-primary-dark rounded-2xl p-8 sm:p-12 text-white">
          <h2 className="text-2xl sm:text-3xl font-bold mb-4">
            ¿Listo para predecir tu primera proteína?
          </h2>
          <p className="text-blue-100 mb-8 max-w-xl mx-auto">
            No necesitas cuenta ni configuración. Simplemente pega tu secuencia y obtén
            resultados en segundos.
          </p>
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 px-8 py-3 bg-white text-primary rounded-lg font-semibold hover:bg-blue-50 transition-colors"
          >
            <Send className="w-4 h-4" />
            Comenzar ahora
          </Link>
        </div>
      </section>
    </div>
  );
}
