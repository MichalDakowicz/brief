import { tables, type Row, type Snapshot } from '@brief/core';
import { supabase, tokenRetry } from '../lib/supabase';
export async function fetchSnapshot(): Promise<Snapshot> {
  const values = await Promise.all(
    tables.map(async (table) => {
      const result: Row[] = [];
      for (let page = 0; ; page++) {
        const rows = (await tokenRetry(() => {
          let query = supabase
            .from(table)
            .select('*')
            .order(table === 'user_settings' ? 'user_id' : table === 'chat_briefs' ? 'chat_id' : 'id');
          if (table === 'pcs') query = query.not('paired_at', 'is', null);
          if (table === 'chat_briefs') query = query.order('brief_id');
          return query.range(page * 500, page * 500 + 499);
        })) as Row[];
        result.push(...rows);
        if (rows.length < 500) return result;
      }
    }),
  );
  return Object.fromEntries(tables.map((t, i) => [t, values[i]])) as Snapshot;
}
