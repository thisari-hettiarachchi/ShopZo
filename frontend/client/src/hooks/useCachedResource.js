import { useEffect, useState } from "react";

const EMPTY = [];

export default function useCachedResource(resource) {
  const [result, setResult] = useState(() => ({ resource, data: resource.read() }));
  const current = result.resource === resource ? result : {};
  const data = resource.read() ?? current.data;

  useEffect(() => {
    let cancelled = false;
    resource.load().then(
      (data) => { if (!cancelled) setResult({ resource, data }); },
      (error) => { if (!cancelled) setResult({ resource, data: resource.read(), error }); },
    );
    return () => { cancelled = true; };
  }, [resource]);

  return { data: data ?? EMPTY, loading: data === undefined && !current.error, error: current.error };
}
