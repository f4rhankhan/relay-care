export type BusEvent = {
  channel: string;
  type: string;
  ticketId?: string;
};

type Listener = (event: BusEvent) => void;

const globalForBus = globalThis as unknown as { __relayBus?: Set<Listener> };
const listeners: Set<Listener> = (globalForBus.__relayBus ??= new Set());

export function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function publish(event: BusEvent): void {
  for (const listener of listeners) {
    try {
      listener(event);
    } catch {
      // A broken stream must not stop the others.
    }
  }
}
