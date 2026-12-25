import type { SupabaseClient } from '@supabase/supabase-js';

/** WhatsApp customer-service window: 24 hours from the last customer message. */
export const SERVICE_WINDOW_MS = 24 * 60 * 60 * 1000;

export const WINDOW_CLOSED_CODE = 'window_closed';
export const WINDOW_CLOSED_MESSAGE =
  'The 24-hour customer service window is closed. Send an approved template, or wait for the customer to message again.';

/**
 * True when the customer sent a message in this conversation within the last
 * 24 hours. Fails closed (false) on a DB error so free-form sends are blocked
 * rather than risking a policy violation.
 */
export async function hasOpenServiceWindow(
  db: SupabaseClient,
  conversationId: string,
  now: Date = new Date()
): Promise<boolean> {
  const cutoff = new Date(now.getTime() - SERVICE_WINDOW_MS).toISOString();
  const { data, error } = await db
    .from('messages')
    .select('id')
    .eq('conversation_id', conversationId)
    .eq('sender_type', 'customer')
    .gte('created_at', cutoff)
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error(
      '[send-window] customer window lookup failed:',
      error.message
    );
    return false;
  }
  return Boolean(data);
}
