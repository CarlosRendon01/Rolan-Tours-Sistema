import axios from 'axios';

/** Share only identical pending JSON GETs. Never cache completed business data or share cancellable calls. */
export function installRequestCoordinator(client, { apiBase, onMetric = () => {} }) {
  const pending = new Map();
  const base = new URL(apiBase);
  let generation = 0;
  const notify = (metric) => { try { onMetric(metric); } catch { /* Diagnostics cannot break a request. */ } };
  const clone = (response, config) => ({ ...response, config, data: typeof response.data === 'object' && response.data !== null ? structuredClone(response.data) : response.data });
  const interceptor = client.interceptors.request.use((config) => {
    let url;
    try { url = new URL(client.getUri(config), config.baseURL || base.origin); } catch { return config; }
    if (url.origin !== base.origin || !(url.pathname === base.pathname || url.pathname.startsWith(base.pathname+'/'))) return config;
    const method = (config.method || 'get').toLowerCase();
    if (!['get','head','options'].includes(method)) { generation++; pending.clear(); }
    const original = axios.getAdapter(config.adapter);
    const share = method === 'get' && !config.signal && !config.cancelToken && !['blob','arraybuffer','stream'].includes(config.responseType) && config.deduplicate !== false;
    const headers = Object.entries(config.headers.toJSON()).map(([key,value]) => [key.toLowerCase(),value]).sort(([a],[b]) => a.localeCompare(b));
    url.searchParams.sort();
    const key = JSON.stringify([generation,url.href,headers,config.responseType || '',config.timeout || 0,config.withCredentials || false]);
    config.adapter = async (current) => {
      const started = performance.now();
      if (share && pending.has(key)) {
        notify({ type:'shared', method, path:url.pathname });
        return clone(await pending.get(key), current);
      }
      notify({ type:'network', method, path:url.pathname });
      const operation = Promise.resolve().then(() => original(current));
      if (share) pending.set(key, operation);
      try {
        const response = await operation;
        notify({ type:'complete', method, path:url.pathname, durationMs:performance.now()-started, status:response.status });
        return share ? clone(response,current) : response;
      } catch (error) {
        notify({ type:'error', method, path:url.pathname, durationMs:performance.now()-started, status:error.response?.status });
        throw error;
      } finally {
        if (share && pending.get(key) === operation) pending.delete(key);
      }
    };
    return config;
  });
  return { clear() { generation++; pending.clear(); }, dispose() { client.interceptors.request.eject(interceptor); pending.clear(); } };
}
