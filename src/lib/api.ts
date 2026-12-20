export const AUTH_UNAUTHORIZED_EVENT = 'qalqon:unauthorized';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

function notifyIfUnauthorized(status: number, hadToken: boolean): void {
  if (status === 401 && hadToken && typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(AUTH_UNAUTHORIZED_EVENT));
  }
}

export async function apiRequest<T>(
  url: string,
  options: {
    method?: string;
    token?: string | null;
    body?: unknown;
  } = {},
): Promise<T> {
  const headers = new Headers();
  if (options.token) {
    headers.set('Authorization', `Bearer ${options.token}`);
  }
  if (options.body !== undefined) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(url, {
    method: options.method || 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const contentType = response.headers.get('content-type') || '';
  if (!response.ok) {
    notifyIfUnauthorized(response.status, Boolean(options.token));
    if (contentType.includes('application/json')) {
      const errData = (await response.json()) as { error?: string };
      throw new ApiError(errData.error || `Server xatosi (${response.status})`, response.status);
    }
    throw new ApiError(`Server xatosi (${response.status})`, response.status);
  }

  if (contentType.includes('application/json')) {
    return (await response.json()) as T;
  }
  return (await response.text()) as unknown as T;
}

export async function downloadProtectedFile(
  url: string,
  fileName: string,
  token: string | null,
): Promise<void> {
  const headers = new Headers();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  const resp = await fetch(url, { headers });
  if (!resp.ok) {
    notifyIfUnauthorized(resp.status, Boolean(token));
    throw new ApiError('Hujjatni yuklab oliş uçun ruxsat yoki tarmoq xatosi.', resp.status);
  }
  const blob = await resp.blob();
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(objectUrl);
}

export async function fetchProtectedBlob(
  url: string,
  token: string | null,
): Promise<{ blob: Blob; mimeType: string }> {
  const headers = new Headers();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  const resp = await fetch(url, { headers });
  if (!resp.ok) {
    notifyIfUnauthorized(resp.status, Boolean(token));
    throw new ApiError('Himoyalangan hujjatni köriş uçun ruxsat yoki tarmoq xatosi.', resp.status);
  }
  const mimeType = resp.headers.get('content-type') || 'application/octet-stream';
  const blob = await resp.blob();
  return { blob, mimeType };
}

export function uploadJsonWithProgress<T>(
  url: string,
  options: {
    token?: string | null;
    body: unknown;
    onProgress?: (percent: number) => void;
  },
): Promise<T> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url);
    xhr.setRequestHeader('Content-Type', 'application/json');
    if (options.token) {
      xhr.setRequestHeader('Authorization', `Bearer ${options.token}`);
    }

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && options.onProgress) {
        const percent = Math.min(100, Math.round((event.loaded / event.total) * 100));
        options.onProgress(percent);
      }
    };

    xhr.onload = () => {
      if (options.onProgress) options.onProgress(100);
      try {
        const data = JSON.parse(xhr.responseText || '{}') as T & { error?: string };
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(data);
        } else {
          notifyIfUnauthorized(xhr.status, Boolean(options.token));
          reject(new ApiError(data.error || `Server xatosi (${xhr.status})`, xhr.status));
        }
      } catch {
        reject(new ApiError(`Server javobini öqişda xatolik (${xhr.status})`, xhr.status));
      }
    };

    xhr.onerror = () => {
      reject(new Error('Faylni yuklaşda tarmoq xatosi yuz berdi.'));
    };

    xhr.send(JSON.stringify(options.body));
  });
}
