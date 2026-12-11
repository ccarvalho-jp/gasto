import { getStoredItem, setStoredItem } from '@/api/storage';

const MONITORED_KEY = 'gasto.categorias.monitoradas';

/** Categorias escolhidas no onboarding (preferência local; não há endpoint no MVP). */
export async function getMonitoredCategories(): Promise<number[] | null> {
  const raw = await getStoredItem(MONITORED_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.every((id) => typeof id === 'number')) return parsed;
  } catch {
    // valor inválido — tratado como ausente
  }
  return null;
}

export async function setMonitoredCategories(ids: number[]): Promise<void> {
  await setStoredItem(MONITORED_KEY, JSON.stringify(ids));
}
