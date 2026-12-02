import { getDatabase } from './database';

export const settingsRepository = {
  async get<T>(key: string): Promise<T | undefined> {
    const db = await getDatabase();
    return (await db.get('settings', key)) as T | undefined;
  },
  async set<T>(key: string, value: T): Promise<void> {
    const db = await getDatabase();
    await db.put('settings', value, key);
  },
  async remove(key: string): Promise<void> {
    const db = await getDatabase();
    await db.delete('settings', key);
  },
};
