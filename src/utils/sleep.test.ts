import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { sleep } from './sleep.ts';

describe('sleep', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('resolves after the specified milliseconds', async () => {
    let resolved = false;
    const promise = sleep(1000).then(() => {
      resolved = true;
    });

    await vi.advanceTimersByTimeAsync(999);
    expect(resolved).toBe(false);

    await vi.advanceTimersByTimeAsync(1);
    await expect(promise).resolves.toBeUndefined();
    expect(resolved).toBe(true);
  });

  it('rejects with AbortError when aborted before completion', async () => {
    const controller = new AbortController();
    const promise = sleep(5000, { signal: controller.signal });

    controller.abort();

    await expect(promise).rejects.toMatchObject({ name: 'AbortError' });
  });

  it('rejects immediately if given an already-aborted signal', async () => {
    const signal = AbortSignal.abort();

    await expect(sleep(5000, { signal })).rejects.toMatchObject({
      name: 'AbortError',
    });
  });
});
