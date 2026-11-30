export interface AuditEvent {
  id: string;
  actorId: string | null;
  actorRole: string;
  action: string;
  targetType: string;
  targetId: string;
  reason?: string;
  ipAddress?: string;
  createdAt: string;
}

const memoryAuditBuffer: AuditEvent[] = [];

export function recordAuditEvent(event: Omit<AuditEvent, "id" | "createdAt">): AuditEvent {
  const entry: AuditEvent = {
    ...event,
    id: `aud-${crypto.randomUUID().slice(0, 12)}`,
    createdAt: new Date().toISOString(),
  };
  memoryAuditBuffer.push(entry);
  if (memoryAuditBuffer.length > 500) {
    memoryAuditBuffer.shift();
  }
  return entry;
}

export function listRecentAuditEvents(limit = 50): AuditEvent[] {
  return memoryAuditBuffer.slice(-limit).reverse();
}
