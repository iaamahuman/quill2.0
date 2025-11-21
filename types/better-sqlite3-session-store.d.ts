declare module 'better-sqlite3-session-store' {
  import { Store } from 'express-session';
  
  interface SQLiteStoreOptions {
    path?: string;
    concurrentDB?: boolean;
    expired?: {
      clear?: boolean;
      intervalMs?: number;
    };
  }

  function SqliteStoreFactory(session: any): {
    new (options: SQLiteStoreOptions): Store;
  };

  export = SqliteStoreFactory;
}