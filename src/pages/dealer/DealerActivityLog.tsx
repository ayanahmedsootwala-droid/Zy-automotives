import React, { useEffect, useState } from 'react';
import { Activity, Filter, ChevronDown } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { supabase } from '@/db/supabase';
import { useAuth } from '@/contexts/AuthContext';
import type { DealerActivityLog } from '@/types/types';

const ACTION_ICONS: Record<string, string> = {
  add_vehicle: '🚗', update_vehicle: '✏️', delete_vehicle: '🗑️',
  create_quote: '📄', record_sale: '💰', create_task: '✅',
  schedule_appointment: '📅', add_lead: '👤',
};

const ACTION_LABEL: Record<string, string> = {
  add_vehicle: 'Added vehicle', update_vehicle: 'Updated vehicle', delete_vehicle: 'Deleted vehicle',
  create_quote: 'Created quote', record_sale: 'Recorded sale', create_task: 'Created task',
  schedule_appointment: 'Scheduled appointment', add_lead: 'Added lead',
};

export default function DealerActivityPage() {
  const { user } = useAuth();
  const [logs, setLogs] = useState<DealerActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [limit, setLimit] = useState(25);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      let q = supabase.from('dealer_activity_log').select('*').eq('dealer_id', user.id).order('created_at', { ascending: false }).limit(limit);
      if (filter !== 'all') q = q.eq('action', filter);
      const { data } = await q;
      setLogs(Array.isArray(data) ? data as DealerActivityLog[] : []);
      setLoading(false);
    };
    load();
  }, [user, filter, limit]);

  const actionTypes = ['all', 'add_vehicle', 'update_vehicle', 'delete_vehicle', 'create_quote', 'record_sale', 'create_task', 'schedule_appointment'];

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Activity Log</h1>
          <p className="text-sm text-muted-foreground">Audit trail of all dealership actions</p>
        </div>
        <Select value={filter} onValueChange={setFilter}>
          <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
          <SelectContent>
            {actionTypes.map(a => (
              <SelectItem key={a} value={a} className="capitalize">
                {a === 'all' ? 'All Actions' : ACTION_LABEL[a] ?? a}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="space-y-2">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-14 bg-muted rounded-xl" />)}</div>
      ) : logs.length === 0 ? (
        <div className="py-16 text-center text-muted-foreground">
          <Activity className="w-10 h-10 mx-auto text-muted-foreground/40 mb-3" />
          <p>No activity recorded yet</p>
        </div>
      ) : (
        <>
          <div className="space-y-2">
            {logs.map(log => (
              <Card key={log.id}>
                <CardContent className="p-3 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-muted flex items-center justify-center text-lg shrink-0">
                    {ACTION_ICONS[log.action] ?? '📋'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{ACTION_LABEL[log.action] ?? log.action}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {log.entity_type && <span className="capitalize">{log.entity_type} · </span>}
                      {new Date(log.created_at).toLocaleString()}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
          {logs.length >= limit && (
            <button onClick={() => setLimit(l => l + 25)} className="w-full py-2.5 text-sm text-muted-foreground hover:text-foreground transition-colors border border-dashed border-border rounded-lg">
              Load more
            </button>
          )}
        </>
      )}
    </div>
  );
}
