/* Lets any button on the page open the AI console without prop drilling. */
export type AgentEvent =
  | { type: "open"; from?: HTMLElement | null; starter?: number }
  | { type: "toggle"; from?: HTMLElement | null }
  | { type: "close" };

type Listener = (e: AgentEvent) => void;
const listeners = new Set<Listener>();

export const agentBus = {
  emit(e: AgentEvent) {
    listeners.forEach((l) => l(e));
  },
  subscribe(l: Listener) {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
};
