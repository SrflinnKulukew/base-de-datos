
import { openDB, DBSchema, IDBPDatabase } from 'idb';

const DB_NAME = '3d-print-flow-db';
const MODELS_STORE_NAME = 'models';
const ASSETS_STORE_NAME = 'assets';
const DB_VERSION = 2; // Increment version to handle schema change

interface MyDB extends DBSchema {
  [MODELS_STORE_NAME]: {
    key: string;
    value: File;
  };
  [ASSETS_STORE_NAME]: {
      key: string;
      value: File;
  }
}

let dbPromise: Promise<IDBPDatabase<MyDB>> | null = null;

const getDb = (): Promise<IDBPDatabase<MyDB>> => {
    if (!dbPromise) {
        dbPromise = openDB<MyDB>(DB_NAME, DB_VERSION, {
            upgrade(db, oldVersion) {
                if (oldVersion < 1) {
                    if (!db.objectStoreNames.contains(MODELS_STORE_NAME)) {
                        db.createObjectStore(MODELS_STORE_NAME);
                    }
                }
                if (oldVersion < 2) {
                     if (!db.objectStoreNames.contains(ASSETS_STORE_NAME)) {
                        db.createObjectStore(ASSETS_STORE_NAME);
                    }
                }
            },
        });
    }
    return dbPromise;
};

// Model functions
export const addModel = async (id: string, file: File): Promise<void> => {
    const db = await getDb();
    await db.put(MODELS_STORE_NAME, file, id);
};

export const getModel = async (id: string): Promise<File | undefined> => {
    const db = await getDb();
    return db.get(MODELS_STORE_NAME, id);
};

export const deleteModel = async (id: string): Promise<void> => {
    const db = await getDb();
    await db.delete(MODELS_STORE_NAME, id);
};

export const getAllModels = async (): Promise<{ id: string, file: File }[]> => {
    const db = await getDb();
    const keys = await db.getAllKeys(MODELS_STORE_NAME);
    const files = await db.getAll(MODELS_STORE_NAME);
    return keys.map((key, index) => ({ id: key, file: files[index] }));
};

// Asset functions
export const setAsset = async (key: string, value: File | null) => {
    const db = await getDb();
    if (value === null) {
        return await db.delete(ASSETS_STORE_NAME, key);
    }
    return await db.put(ASSETS_STORE_NAME, value, key);
}

export const getAsset = async (key: string): Promise<File | undefined> => {
    const db = await getDb();
    return await db.get(ASSETS_STORE_NAME, key);
}
