import { setTimeout } from 'node:timers/promises';

export interface DelayOptions {
  signal?: AbortSignal;
  /** Keep the Node.js event loop active while waiting (default: true) */
  ref?: boolean;
}

export const sleep = (ms: number, options?: DelayOptions): Promise<void> => setTimeout(ms, undefined, options);
