export class ApiError extends Error {
  constructor(message, {
    kind,
    status = null,
    code = null,
    details = null,
    url = null,
    cause,
  } = {}) {
    super(message, cause === undefined ? undefined : { cause });
    this.name = "ApiError";
    this.kind = kind;
    this.status = status;
    this.code = code;
    this.details = details;
    this.url = url;
  }
}

const ALLOWED_METHODS = new Set(["GET", "POST", "PATCH", "DELETE"]);

function checkedBaseUrl(baseUrl) {
  if (typeof baseUrl !== "string" || baseUrl.trim() === "") {
    throw new TypeError("baseUrl должен быть абсолютным адресом.");
  }

  const parsed = new URL(baseUrl);
  if (!["http:", "https:"].includes(parsed.protocol) || parsed.search || parsed.hash) {
    throw new TypeError("baseUrl должен быть http- или https-адресом без query и hash.");
  }

  return parsed;
}

export function buildUrl(baseUrl, path, query = {}) {
  const parsed = checkedBaseUrl(baseUrl);

  if (typeof path !== "string" || path.trim() === "" || path.includes("?") || path.includes("#")) {
    throw new TypeError("path должен быть непустым относительным путём.");
  }

  if (query === null || typeof query !== "object" || Array.isArray(query)) {
    throw new TypeError("query должен быть обычным объектом.");
  }

  const basePath = parsed.pathname.replace(/\/+$/, "");
  const relativePath = path.replace(/^\/+/, "");
  const url = new URL(`${parsed.origin}${basePath}/${relativePath}`);

  for (const [name, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === "") continue;
    url.searchParams.set(name, String(value));
  }

  return url.toString();
}

export function createApiClient({
  baseUrl,
  fetchFn = globalThis.fetch,
  timeoutMs = 3000,
} = {}) {
  buildUrl(baseUrl, "/");

  if (typeof fetchFn !== "function") {
    throw new TypeError("fetchFn должен быть функцией.");
  }

  if (!Number.isSafeInteger(timeoutMs) || timeoutMs <= 0) {
    throw new TypeError("timeoutMs должен быть положительным целым числом.");
  }

  return {
    async requestJson(path, {
      method = "GET",
      query = {},
      body,
      signal,
      timeoutMs: requestTimeoutMs = timeoutMs,
    } = {}) {
      if (typeof method !== "string") {
        throw new TypeError("method должен быть строкой.");
      }

      const normalizedMethod = method.toUpperCase();
      if (!ALLOWED_METHODS.has(normalizedMethod)) {
        throw new TypeError("Поддерживаются только GET, POST, PATCH и DELETE.");
      }

      if (normalizedMethod === "GET" && body !== undefined) {
        throw new TypeError("GET-запрос не может содержать тело.");
      }

      if (signal !== undefined && !(signal instanceof AbortSignal)) {
        throw new TypeError("signal должен быть AbortSignal.");
      }

      if (!Number.isSafeInteger(requestTimeoutMs) || requestTimeoutMs <= 0) {
        throw new TypeError("timeoutMs должен быть положительным целым числом.");
      }

      const url = buildUrl(baseUrl, path, query);
      const headers = { Accept: "application/json" };
      let serializedBody;

      if (body !== undefined) {
        headers["Content-Type"] = "application/json";
        serializedBody = JSON.stringify(body);
      }

      const timeoutSignal = AbortSignal.timeout(requestTimeoutMs);
      const combinedSignal = signal
        ? AbortSignal.any([signal, timeoutSignal])
        : timeoutSignal;

      let response;
      try {
        response = await fetchFn(url, {
          method: normalizedMethod,
          headers,
          signal: combinedSignal,
          ...(serializedBody === undefined ? {} : { body: serializedBody }),
        });
      } catch (cause) {
        if (signal?.aborted) {
          throw new ApiError("Запрос отменён.", { kind: "aborted", cause, url });
        }
        if (timeoutSignal.aborted) {
          throw new ApiError("Время ожидания запроса истекло.", { kind: "timeout", cause, url });
        }
        throw new ApiError("Не удалось выполнить запрос.", { kind: "network", cause, url });
      }

      if (!(response instanceof Response)) {
        throw new ApiError("Получен ответ неверного типа.", { kind: "invalid-response", url });
      }

      if (!response.ok) {
        let payload = null;
        try {
          payload = await response.json();
        } catch {}

        const errorData = payload
          && typeof payload === "object"
          && payload.error
          && typeof payload.error === "object"
          ? payload.error
          : {};

        throw new ApiError(
          typeof errorData.message === "string" ? errorData.message : `HTTP ${response.status}`,
          {
            kind: "http",
            status: response.status,
            code: typeof errorData.code === "string" ? errorData.code : null,
            details: errorData.details ?? null,
            url,
          },
        );
      }

      if (response.status === 204) return null;

      const contentType = response.headers.get("content-type") ?? "";
      if (!contentType.toLowerCase().includes("application/json")) {
        throw new ApiError("Ожидался JSON.", { kind: "invalid-response", url });
      }

      try {
        return await response.json();
      } catch (cause) {
        throw new ApiError("Не удалось разобрать JSON.", { kind: "invalid-response", cause, url });
      }
    },
  };
}
