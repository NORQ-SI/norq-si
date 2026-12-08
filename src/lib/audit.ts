import "server-only";
import { db } from "@/lib/db";
import { log } from "@/lib/log";

export async function audit(
  actor: { id: string; email: string } | null,
  action: string,
  entity: string,
  entityId: string | null,
  metadata: Record<string, unknown> = {},
) {
  try {
    await db().insert("audit_logs", {
      actor_id: actor?.id ?? null,
      actor_email: actor?.email ?? null,
      action,
      entity,
      entity_id: entityId,
      metadata,
    });
  } catch (e) {
    log.error("audit write failed", e);
  }
}
