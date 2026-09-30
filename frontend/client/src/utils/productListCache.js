import { createCachedResource } from "./cachedResource.js";

export const createProductListCache = (fetchProducts) => {
  const resources = new Map();
  return (params = {}) => {
    const normalized = { sort: "latest", limit: "24", page: "1" };
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== "") {
        normalized[key] = String(value);
      }
    }
    const key = new URLSearchParams(Object.entries(normalized).sort()).toString();
    let resource = resources.get(key);
    if (!resource) {
      resource = createCachedResource(async () => {
        const data = await fetchProducts(normalized);
        if (!Array.isArray(data)) throw new Error("Failed to load products");
        return data;
      });
    }
    resources.delete(key);
    resources.set(key, resource);
    if (resources.size > 30) resources.delete(resources.keys().next().value);
    return resource;
  };
};
