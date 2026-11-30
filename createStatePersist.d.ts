export interface PersistStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

export interface SetStatePersist {
  <T>(dbName: string, fieldKey: string, fieldValue: T): Promise<void>;
  (dbName: string, fields: Record<string, unknown>): Promise<void>;
}

export interface PersistStatus {
  ready: boolean;
  error: unknown;
}

export interface PersistApi {
  useStatePersist<T>(dbName: string, fieldKey: string, fieldValue: T): [
    Record<string, T>, SetStatePersist, PersistStatus
  ];
  getStatePersist<T = unknown>(dbName: string): Promise<Record<string, T> | null>;
  setStatePersist: SetStatePersist;
  removeStatePersist(dbName: string, fieldKey: string): Promise<void>;
  clearStatePersist(dbName: string): Promise<void>;
  debugStatePersist(dbName: string): Promise<void>;
}

export function createStatePersist(storage: PersistStorage): PersistApi;
