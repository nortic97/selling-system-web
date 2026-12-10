import { HttpErrorResponse } from '@angular/common/http';
import { RestModelErrorResponseDTO } from '../models/auth.model';

export const GENERIC_ERROR_MESSAGE =
  'Ha ocurrido un error inesperado. Por favor intente nuevamente.';

/**
 * Extrae el payload de error del backend si tiene la estructura esperada.
 */
export function extractErrorPayload(error: unknown): Partial<RestModelErrorResponseDTO> | null {
  const rawError =
    error instanceof HttpErrorResponse
      ? error.error
      : error && typeof error === 'object' && 'error' in error
        ? (error as { error?: unknown }).error
        : error;

  if (!rawError) {
    return null;
  }

  if (typeof rawError === 'string') {
    const trimmed = rawError.trim();
    if (!trimmed) {
      return null;
    }

    try {
      const parsed: unknown = JSON.parse(trimmed);
      if (parsed && typeof parsed === 'object') {
        return parsed as Partial<RestModelErrorResponseDTO>;
      }
    } catch {
      if (!trimmed.startsWith('<')) {
        return { message: trimmed };
      }
    }
    return null;
  }

  if (typeof rawError === 'object') {
    const candidate = rawError as Record<string, unknown>;
    if ('message' in candidate || 'code' in candidate || 'details' in candidate) {
      return candidate as Partial<RestModelErrorResponseDTO>;
    }
  }

  return null;
}

/**
 * Extrae el mensaje de error desde la respuesta del backend ({ code, message, timestamp }).
 * Si no encuentra un mensaje válido, retorna un mensaje genérico.
 */
export function extractApiErrorMessage(
  error: unknown,
  fallbackMessage: string = GENERIC_ERROR_MESSAGE
): string {
  const payload = extractErrorPayload(error);

  if (typeof payload?.message === 'string' && payload.message.trim().length > 0) {
    return payload.message.trim();
  }

  if (Array.isArray(payload?.details) && payload.details.length > 0) {
    const detailMessages = payload.details
      .map((detail) => (typeof detail?.message === 'string' ? detail.message.trim() : ''))
      .filter((msg) => msg.length > 0);

    if (detailMessages.length > 0) {
      return detailMessages.join(' ');
    }
  }

  if (error instanceof HttpErrorResponse && error.status === 0) {
    return 'No se pudo conectar con el servidor. Verifique su conexión e intente nuevamente.';
  }

  return fallbackMessage;
}
