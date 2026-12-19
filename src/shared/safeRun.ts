export interface LifecycleModule {
  start: () => void;
  destroy: () => void;
}

/**
 * Executes a module action inside a defensive try/catch boundary so a DOM or API
 * change affecting one feature never crashes unrelated modules.
 */
export function safeCall<T>(
  moduleName: string,
  phase: string,
  fn: () => T
): T | undefined {
  try {
    return fn();
  } catch (err) {
    console.warn(`[SuperMusic:${moduleName}] ${phase} isolated error:`, err);
    return undefined;
  }
}

export function safeStartModules(
  modules: ReadonlyArray<readonly [string, LifecycleModule]>
): void {
  for (const [name, mod] of modules) {
    safeCall(name, 'start', () => mod.start());
  }
}

export function safeDestroyModules(
  modules: ReadonlyArray<readonly [string, LifecycleModule]>
): void {
  for (let i = modules.length - 1; i >= 0; i--) {
    const entry = modules[i];
    if (!entry) continue;
    const [name, mod] = entry;
    safeCall(name, 'destroy', () => mod.destroy());
  }
}
