import { parseRecords, Records } from '../domain/records';

/** 文字列を保存する場所。アプリでは expo-sqlite/kv-store、テストではメモリを使う。 */
export type KeyValueStorage = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
};

const KEY = 'records.v1';

export type LoadResult = { ok: true; records: Records } | { ok: false };

export async function loadRecords(storage: KeyValueStorage): Promise<LoadResult> {
  const records = parseRecords(await storage.getItem(KEY));
  return records === null ? { ok: false } : { ok: true, records };
}

export async function saveRecords(storage: KeyValueStorage, records: Records): Promise<void> {
  await storage.setItem(KEY, JSON.stringify(records));
}

export function memoryStorage(initial: Record<string, string> = {}): KeyValueStorage & {
  data: Record<string, string>;
} {
  const data = { ...initial };
  return {
    data,
    getItem: async (key) => data[key] ?? null,
    setItem: async (key, value) => {
      data[key] = value;
    },
  };
}
