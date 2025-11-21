declare module 'connect-sqlite3' {
  import { Store } from 'express-session';
  
  interface SQLiteStoreFactory {
    new (options: any): Store;
  }
  
  export default function(options: any): SQLiteStoreFactory;
}