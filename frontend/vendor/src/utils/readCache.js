/** Short-lived, account-scoped cache shared by all service clients. */
export function createReadCache(maxAge = 30_000) {
  const entries = new Map();
  let activeScope;
  const clear = () => entries.clear();

  const run = async ({ key, scope, load, mutation = false, cache = true }) => {
    if (scope !== activeScope) {
      clear();
      activeScope = scope;
    }
    if (mutation) {
      clear();
      try { return await load(); } finally { clear(); }
    }
    if (!cache) {
      entries.delete(key);
      return load();
    }
    const previous = entries.get(key);
    if (previous && (previous.pending || Date.now() - previous.at < maxAge)) {
      return previous.promise;
    }
    const entry = { pending: true, at: 0 };
    entry.promise = Promise.resolve().then(load).then((response) => {
      entry.pending = false;
      entry.at = Date.now();
      return response;
    }, (error) => {
      if (entries.get(key) === entry) entries.delete(key);
      throw error;
    });
    entries.delete(key);
    entries.set(key, entry);
    if (entries.size > 60) entries.delete(entries.keys().next().value);
    return entry.promise;
  };
  return { run, clear };
}
