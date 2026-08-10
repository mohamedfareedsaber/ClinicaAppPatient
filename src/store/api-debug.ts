import { create } from 'zustand';

import { developmentToolsEnabled } from '@/config/development';

export type ApiRequestState = 'pending' | 'success' | 'error';

export interface ApiRequestEntry {
  id: string;
  method: string;
  path: string;
  startedAt: number;
  durationMs?: number;
  status?: number;
  state: ApiRequestState;
  requestSummary?: string;
  responseSummary?: string;
  requestId?: string;
}

interface ApiDebugState {
  entries: ApiRequestEntry[];
  begin: (request: Pick<ApiRequestEntry, 'method' | 'path' | 'requestSummary'>) => string | null;
  finish: (
    id: string | null | undefined,
    result: Pick<ApiRequestEntry, 'state' | 'status' | 'responseSummary' | 'requestId'>
  ) => void;
  clear: () => void;
}

const maximumEntries = 100;
let sequence = 0;

export const useApiDebugStore = create<ApiDebugState>((set) => ({
  entries: [],
  begin: (request) => {
    if (!developmentToolsEnabled) return null;
    const id = `${Date.now()}-${sequence += 1}`;
    const entry: ApiRequestEntry = {
      ...request,
      id,
      method: request.method.toUpperCase(),
      path: sanitizePath(request.path),
      startedAt: Date.now(),
      state: 'pending'
    };
    set((state) => ({ entries: [entry, ...state.entries].slice(0, maximumEntries) }));
    return id;
  },
  finish: (id, result) => {
    if (!developmentToolsEnabled || !id) return;
    set((state) => ({
      entries: state.entries.map((entry) =>
        entry.id === id
          ? {
              ...entry,
              ...result,
              durationMs: Math.max(0, Date.now() - entry.startedAt)
            }
          : entry
      )
    }));
  },
  clear: () => set({ entries: [] })
}));

export function beginApiRequest(input: {
  method?: string;
  path?: string;
  params?: unknown;
  data?: unknown;
}): string | null {
  if (!developmentToolsEnabled) return null;
  const summaries = [
    summarizeValue(input.params, 'params'),
    summarizeValue(input.data, 'body')
  ].filter(Boolean);
  return useApiDebugStore.getState().begin({
    method: input.method ?? 'GET',
    path: input.path ?? '/',
    requestSummary: summaries.join(' · ') || undefined
  });
}

export function finishApiRequest(
  id: string | null | undefined,
  input: {
    state: Exclude<ApiRequestState, 'pending'>;
    status?: number;
    data?: unknown;
    error?: unknown;
    requestId?: unknown;
  }
) {
  if (!developmentToolsEnabled || !id) return;
  useApiDebugStore.getState().finish(id, {
    state: input.state,
    status: input.status,
    responseSummary:
      input.state === 'success'
        ? summarizeResponse(input.data)
        : summarizeError(input.error),
    requestId: input.requestId ? '<redacted>' : undefined
  });
}

function sanitizePath(value: string): string {
  const withoutOrigin = value.replace(/^https?:\/\/[^/]+/i, '');
  return withoutOrigin
    .replace(/[0-9a-f]{8}-[0-9a-f-]{27,}/gi, ':identifier')
    .replace(/\/\d+(?=\/|$|\?)/g, '/:id')
    .replace(/([?&][^=]+)=([^&]+)/g, '$1=<redacted>');
}

function summarizeValue(value: unknown, label: string): string | undefined {
  if (value === null || value === undefined) return undefined;
  if (typeof FormData !== 'undefined' && value instanceof FormData) {
    return `${label}: multipart form`;
  }
  if (Array.isArray(value)) return `${label}: ${value.length} item(s)`;
  if (typeof value !== 'object') return `${label}: ${typeof value}`;

  const keys = Object.keys(value as Record<string, unknown>);
  if (keys.length === 0) return `${label}: empty object`;
  const safeKeys = keys
    .filter((key) => !isSensitiveKey(key))
    .slice(0, 8)
    .join(', ');
  const hiddenCount = keys.filter(isSensitiveKey).length;
  return `${label}: ${safeKeys || 'protected fields'}${hiddenCount ? ` · ${hiddenCount} protected` : ''}`;
}

function summarizeResponse(value: unknown): string {
  if (!value || typeof value !== 'object') return 'Response received';
  const envelope = value as Record<string, unknown>;
  if ('ok' in envelope) {
    const data = envelope.data;
    const shape = Array.isArray(data)
      ? `${data.length} item(s)`
      : data && typeof data === 'object'
        ? 'object'
        : data === null
          ? 'empty'
          : typeof data;
    return `Envelope ${envelope.ok === true ? 'OK' : 'failed'} · ${shape}`;
  }
  return Array.isArray(value)
    ? `${value.length} item(s) received`
    : 'Object received';
}

function summarizeError(value: unknown): string {
  if (!value || typeof value !== 'object') return 'Request failed';
  const error = value as Record<string, unknown>;
  const code = typeof error.code === 'string' ? error.code : undefined;
  const message =
    typeof error.message === 'string'
      ? protectMessage(error.message).slice(0, 160)
      : undefined;
  return [code, message].filter(Boolean).join(' · ') || 'Request failed';
}

function protectMessage(value: string): string {
  return value
    .replace(/Bearer\s+[A-Za-z0-9._~-]+/gi, 'Bearer <redacted>')
    .replace(/PT-\d+/gi, '<redacted patient code>')
    .replace(/\b01\d{9}\b/g, '<redacted mobile>')
    .replace(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/g, '<redacted email>');
}

function isSensitiveKey(key: string): boolean {
  return /authorization|token|secret|password|patient|device|code|(^|_)id$|mobile|phone|email|birth|address|street|building|file|uri|name/i.test(
    key
  );
}
