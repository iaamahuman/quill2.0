import { storage as sqlStorage } from './storage-fixed';
import type { DataStore } from './storage-interface';

// Export storage instance (SQLite implementation)
export const storage: DataStore = sqlStorage;
