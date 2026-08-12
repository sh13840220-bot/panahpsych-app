// Fix for iframe/sandbox environments where window.fetch has only a getter
if (typeof window !== 'undefined') {
  try {
    const safeNativeFetch = typeof window.fetch === 'function' ? window.fetch.bind(window) : undefined;
    let currentFetch: any = safeNativeFetch;

    const getter = function () {
      return currentFetch || safeNativeFetch;
    };
    const setter = function (v: any) {
      currentFetch = v;
    };

    const applyPolyfill = (target: any) => {
      if (!target) return false;
      try {
        const desc = Object.getOwnPropertyDescriptor(target, 'fetch');
        if (!desc || desc.configurable) {
          Object.defineProperty(target, 'fetch', {
            get: getter,
            set: setter,
            configurable: true,
            enumerable: true,
          });
          return true;
        }
      } catch (e) {
        // Ignore
      }
      return false;
    };

    // 1. Try Window.prototype first
    const proto = Object.getPrototypeOf(window) || (typeof Window !== 'undefined' && Window.prototype);
    applyPolyfill(proto);

    // 2. Try window instance
    applyPolyfill(window);

    // 3. Try globalThis if distinct from window
    if (typeof globalThis !== 'undefined' && globalThis !== (window as any)) {
      applyPolyfill(globalThis);
    }
  } catch (e) {
    // Top-level guard
  }
}

export {};

