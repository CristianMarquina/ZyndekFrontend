import { Outlet } from 'react-router-dom';
import Header from './Header';

export default function Layout() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="bg-white border-t border-gray-200 py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 text-center text-sm text-gray-500">
          <p>
            LocalFold — Impacthón 2026 · Cátedra Camelia Medicina Personalizada / Plexus
          </p>
          <p className="mt-1">
            API Mock CESGA Finis Terrae III · GDG Santiago de Compostela
          </p>
        </div>
      </footer>
    </div>
  );
}
