/** Keep data across route changes and share requests that are still loading. */
export const createCachedResource = (fetchData, maxAge = 60_000) => {
  let data;
  let updatedAt = 0;
  let pending = null;

  return {
    read: () => data,
    load: () => {
      if (pending) return pending;
      if (data !== undefined && Date.now() - updatedAt < maxAge) {
        return Promise.resolve(data);
      }

      pending = Promise.resolve()
        .then(fetchData)
        .then((result) => {
          data = result;
          updatedAt = Date.now();
          return data;
        })
        .finally(() => {
          pending = null;
        });
      return pending;
    },
  };
};
