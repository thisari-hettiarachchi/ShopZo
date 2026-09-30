import axios from "axios";
import { createReadCache } from "../utils/readCache";
import { getVendorToken } from "../utils/authStorage";

const cache = createReadCache();

function create(config) {
  const client = axios.create(config);
  const adapter = axios.getAdapter(client.defaults.adapter);
  client.defaults.adapter = async (request) => {
    const method = (request.method || "get").toLowerCase();
    const url = client.getUri(request);
    const response = await cache.run({
      key: `${url}|${request.headers?.Authorization || ""}|${request.responseType || "json"}`,
      scope: getVendorToken(),
      mutation: !["get", "head", "options"].includes(method),
      cache: method === "get" && request.cache !== false && !request.signal && !request.cancelToken
        && !/\/(chat|notifications|auth)(\/|\?|$)/.test(url)
        && (!request.responseType || request.responseType === "json"),
      load: () => adapter(request),
    });
    return { ...response, config: request, data: structuredClone(response.data) };
  };
  return client;
}

const api = create();
api.create = create;
export default api;
