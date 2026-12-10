import { Injectable, signal } from '@angular/core';

export type MessageType = 'success' | 'error' | 'warning' | 'info';

export interface ToastMessage {
  id: number;
  type: MessageType;
  text: string;
  title?: string;
}

export interface MessageOptions {
  title?: string;
  durationMs?: number;
}

@Injectable({
  providedIn: 'root'
})
export class MessageService {
  private nextId = 1;
  private readonly timers = new Map<number, ReturnType<typeof setTimeout>>();

  private readonly _messages = signal<ToastMessage[]>([]);
  readonly messages = this._messages.asReadonly();

  show(type: MessageType, text: string, options: MessageOptions = {}): number {
    const id = this.nextId++;
    const trimmedText = text.trim();
    if (!trimmedText) {
      return id;
    }

    const message: ToastMessage = {
      id,
      type,
      text: trimmedText,
      title: options.title
    };

    this._messages.update((current) => [...current, message]);

    const durationMs = options.durationMs ?? 5000;
    if (durationMs > 0 && typeof window !== 'undefined') {
      const timer = setTimeout(() => {
        this.dismiss(id);
      }, durationMs);
      this.timers.set(id, timer);
    }

    return id;
  }

  success(text: string, title?: string, durationMs?: number): number {
    return this.show('success', text, { title, durationMs });
  }

  error(text: string, title?: string, durationMs?: number): number {
    return this.show('error', text, { title, durationMs });
  }

  warning(text: string, title?: string, durationMs?: number): number {
    return this.show('warning', text, { title, durationMs });
  }

  info(text: string, title?: string, durationMs?: number): number {
    return this.show('info', text, { title, durationMs });
  }

  dismiss(id: number): void {
    const timer = this.timers.get(id);
    if (timer !== undefined) {
      clearTimeout(timer);
      this.timers.delete(id);
    }
    this._messages.update((current) => current.filter((msg) => msg.id !== id));
  }

  clear(): void {
    this.timers.forEach((timer) => clearTimeout(timer));
    this.timers.clear();
    this._messages.set([]);
  }
}
