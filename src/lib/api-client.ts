// Cliente fino para los Route Handlers. Devuelve el cuerpo o lanza ApiClientError con el mensaje del servidor.
export class ApiClientError extends Error {
  constructor(
    public code: string,
    message: string,
    public status: number,
    public details?: unknown,
  ) {
    super(message)
  }
}

export async function api<T>(url: string, init?: Omit<RequestInit, 'body'> & { json?: unknown; body?: BodyInit }): Promise<T> {
  const { json, headers, ...rest } = init ?? {}
  let res: Response
  try {
    res = await fetch(url, {
      ...rest,
      headers: json !== undefined ? { 'content-type': 'application/json', ...headers } : headers,
      body: json !== undefined ? JSON.stringify(json) : rest.body,
    })
  } catch {
    throw new ApiClientError('RED', 'Sin conexión con el servidor. Revisa la red e intenta de nuevo.', 0)
  }
  const data = await res.json().catch(() => null)
  if (!res.ok) {
    const err = data?.error
    throw new ApiClientError(err?.code ?? 'ERROR', err?.message ?? `Error ${res.status}`, res.status, err?.details)
  }
  return data as T
}
