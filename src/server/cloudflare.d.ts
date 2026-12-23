/**
 * The few parts of Cloudflare's runtime that the site uses. The complete list (.cloudflare/types) describes a server
 * without a page and clashes with the types of the browser, so it is not loaded.
 * Reference: https://developers.cloudflare.com/workers/runtime-apis/
 */
declare module 'cloudflare:workers' {
  interface State {
    readonly storage: {
      readonly sql: {
        exec<Row>(query: string, ...values: (string | number)[]): { toArray(): Row[] };
      };
      setAlarm(time: number): Promise<void>;
    };
  }
  /** An object that exists only once for the whole site and has its own small storage. */
  export abstract class DurableObject {
    protected readonly ctx: State;
    constructor(ctx: State, env: unknown);
    alarm?(): void | Promise<void>;
  }
}

type Env = Record<string, never>;

interface ExecutionContext {
  /** What src/worker.ts exports, ready to be called. */
  readonly exports: {
    readonly InquiryCounter: {
      getByName(name: string): Pick<import('./inquiry/counter').InquiryCounter, 'allow'>;
    };
  };
}

interface ExportedHandler<Bindings> {
  fetch?(request: Request, env: Bindings, context: ExecutionContext): Response | Promise<Response>;
}
