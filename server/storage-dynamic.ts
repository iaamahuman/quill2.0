import { SQLStorage } from './storage-sql-new';
import { InMemoryStorage } from './storage-memory';
import type { Storage } from './storage-interface';

// Choose either in-memory or SQL storage based on environment
const isTestingOrInMemory = process.env.NODE_ENV === 'test' || process.env.USE_IN_MEMORY_DB === 'true';

// Create and export storage instance
export const storage: Storage = isTestingOrInMemory ? new InMemoryStorage() : new SQLStorage();