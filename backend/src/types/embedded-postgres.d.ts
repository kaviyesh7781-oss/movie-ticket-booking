declare module 'embedded-postgres' {
  interface EmbeddedPostgresOptions {
    databaseDir: string;
    port?: number;
    user?: string;
    password?: string;
    authMethod?: 'scram-sha-256' | 'password' | 'md5';
    persistent?: boolean;
    initdbFlags?: string[];
    postgresFlags?: string[];
    createPostgresUser?: boolean;
    autoRehydrateSymlinks?: boolean;
    onLog?: (message: string | unknown) => void;
    onError?: (message: string | Error | unknown) => void;
  }

  interface PgLikeClient {
    connect(): Promise<void>;
    end(): Promise<void>;
    query(
      text: string,
      values?: unknown[],
    ): Promise<{ rows: unknown[]; rowCount: number | null }>;
  }

  export default class EmbeddedPostgres {
    constructor(options: EmbeddedPostgresOptions);
    initialise(): Promise<void>;
    start(): Promise<void>;
    stop(): Promise<void>;
    createDatabase(name: string): Promise<void>;
    dropDatabase(name: string): Promise<void>;
    getPgClient(): PgLikeClient;
  }
}
