export interface FrameMetrics { left: number; top: number; width: number }
type PlayerUpdate = { failed: true } | { failed: false; index: number; ready: boolean; metrics: FrameMetrics | null };

export function readPlayerEvent(event: Pick<MessageEvent, 'origin' | 'source' | 'data'>,
  origin: string, frame: Window | null | undefined, run: string, pageCount: number): PlayerUpdate | null {
  if (!frame || event.source !== frame || event.origin !== origin) return null;
  const message = event.data;
  if (!message || message.run !== run || message.experiment !== 9) return null;
  if (message.type === 'experiment9-player-error') return { failed: true };
  if (message.type !== 'experiment9-player' || !Number.isInteger(message.index) ||
      message.index < 0 || message.index >= pageCount || typeof message.ready !== 'boolean') return null;
  const rect = message.metrics;
  if (rect !== null && (!rect || !Number.isFinite(rect.left) || !Number.isFinite(rect.top) ||
      !Number.isFinite(rect.width) || rect.width <= 0)) return null;
  return { failed: false, index: message.index, ready: message.ready && rect !== null, metrics: rect };
}
