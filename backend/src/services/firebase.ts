import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import path from 'path';
import fs from 'fs';

// Ruta al service account
const keyPath = path.resolve(process.cwd(), 'serviceAccountKey.json');
console.log('🔑 Buscando credenciales en:', keyPath, '→', fs.existsSync(keyPath) ? '✅' : '❌');

if (fs.existsSync(keyPath)) {
  const serviceAccount = JSON.parse(fs.readFileSync(keyPath, 'utf-8'));
  initializeApp({
    credential: cert(serviceAccount),
  });
  console.log('🔥 Firebase inicializado (proyecto:', serviceAccount.project_id, ')');
} else {
  console.warn('⚠️  serviceAccountKey.json no encontrado');
  initializeApp();
}

// Usar 'default' sin paréntesis — así está nombrada la DB en GCP
export const db = getFirestore('default');
db.settings({ preferRest: true });
