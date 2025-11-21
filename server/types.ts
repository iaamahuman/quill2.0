import 'express-session';

declare module 'express-session' {
  interface Session {
    userId?: string;
    user?: {
      id: string;
      username: string;
      email: string;
      avatar?: string;
    };
    token?: string;
  }
}