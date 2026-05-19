import React, { useEffect, useState } from 'react';
import {
  Building2, Plus, Search, Shield, ShieldOff, Trash2, Eye,
  UserPlus, ChevronRight, Activity
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from '@/components/ui/table';
import { supabase } from '@/db/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import type { Profile, DealerRoleAudit, DealerActivityLog } from '@/types/types';

interface DealerUser extends Profile {
  dealer_profiles?: {
    dealership_name: string;
    is_suspended: boolean;
    city: string | null;
  } | null;
}

const ACTION_LABEL: Record<string, string> = {
  add_vehicle: 'Added vehicle', update_vehicle: 'Updated vehicle', delete_vehicle: 'Deleted vehicle',
  create_quote: 'Created quote', record_sale: 'Recorded sale', create_task: 'Created task',
  schedule_appointment: 'Scheduled appointment',
};

export default function AdminDealers() {
  const { user } = useAuth();
  const [dealers, setDealers] = useState<DealerUser[]>([]);
  const [allUsers, setAllUsers] = useState<Profile[]>([]);
  const [audit, setAudit] = useState<DealerRoleAudit[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [assignDialog, setAssignDialog] = useState(false);
  const [selectedUser, setSelectedUser] = useState('');
  const [dealerName, setDealerName] = useState('');
  const [saving, setSaving] = useState(false);
  const [viewLogs, setViewLogs] = useState<DealerActivityLog[] | null>(null);
  const [logsDialog, setLogsDialog] = useState(false);
  const [logsDealer, setLogsDealer] = useState('');
  const [userSearch, setUserSearch] = useState('');

  const fetchDealers = async () => {
    const { data } = await supabase
      .from('profiles')
      .select('*, dealer_profiles(dealership_name,is_suspended,city)')
      .eq('role', 'dealership')
      .order('created_at', { ascending: false });
    setDealers(Array.isArray(data) ? data as DealerUser[] : []);
  };

  const fetchAudit = async () => {
    const { data } = await supabase
      .from('dealer_role_audit')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);
    setAudit(Array.isArray(data) ? data as DealerRoleAudit[] : []);
  };

  const fetchAllUsers = async () => {
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .neq('role', 'dealership')
      .order('full_name');
    setAllUsers(Array.isArray(data) ? data as Profile[] : []);
  };

  useEffect(() => {
    Promise.all([fetchDealers(), fetchAudit(), fetchAllUsers()]).then(() => setLoading(false));
  }, []);

  const assignDealer = async () => {
    if (!user || !selectedUser || !dealerName.trim()) { toast.error('Select user and enter dealership name'); return; }
    // Check not already dealer
    const existing = dealers.find(d => d.id === selectedUser);
    if (existing) { toast.error('User already has dealership role'); return; }

    setSaving(true);
    const { error: roleError } = await supabase.from('profiles').update({ role: 'dealership' }).eq('id', selectedUser);
    if (roleError) { toast.error('Failed to assign role'); setSaving(false); return; }

    // Upsert dealer profile
    await supabase.from('dealer_profiles').upsert({ id: selectedUser, dealership_name: dealerName }, { onConflict: 'id' });

    // Log the action
    await supabase.from('dealer_role_audit').insert({ admin_id: user.id, target_user_id: selectedUser, action: 'assign' });

    toast.success('Dealership role assigned');
    setSaving(false); setAssignDialog(false); setSelectedUser(''); setDealerName('');
    fetchDealers(); fetchAudit(); fetchAllUsers();
  };

  const revokeDealer = async (dealerId: string) => {
    if (!user || !confirm('Revoke dealership role? This will convert the user to a regular user.')) return;
    // Check if dealer already has role
    const d = dealers.find(x => x.id === dealerId);
    if (!d) { toast.error('User does not have dealership role'); return; }

    await supabase.from('profiles').update({ role: 'user' }).eq('id', dealerId);
    await supabase.from('dealer_role_audit').insert({ admin_id: user.id, target_user_id: dealerId, action: 'revoke' });
    toast.success('Dealership role revoked');
    fetchDealers(); fetchAudit();
  };

  const toggleSuspend = async (dealer: DealerUser) => {
    if (!user) return;
    const isSuspended = dealer.dealer_profiles?.is_suspended ?? false;
    const action = isSuspended ? 'reactivate' : 'suspend';
    await supabase.from('dealer_profiles').update({ is_suspended: !isSuspended }).eq('id', dealer.id);
    await supabase.from('dealer_role_audit').insert({ admin_id: user.id, target_user_id: dealer.id, action });
    toast.success(isSuspended ? 'Dealer reactivated' : 'Dealer suspended');
    fetchDealers(); fetchAudit();
  };

  const viewDealerLogs = async (dealer: DealerUser) => {
    setLogsDealer(dealer.dealer_profiles?.dealership_name ?? dealer.full_name ?? 'Dealer');
    const { data } = await supabase
      .from('dealer_activity_log')
      .select('*')
      .eq('dealer_id', dealer.id)
      .order('created_at', { ascending: false })
      .limit(30);
    setViewLogs(Array.isArray(data) ? data as DealerActivityLog[] : []);
    setLogsDialog(true);
  };

  const filtered = dealers.filter(d => {
    const q = search.toLowerCase();
    return !q || (d.full_name ?? '').toLowerCase().includes(q) || (d.email ?? '').toLowerCase().includes(q) || (d.dealer_profiles?.dealership_name ?? '').toLowerCase().includes(q);
  });

  const filteredUsers = allUsers.filter(u => {
    const q = userSearch.toLowerCase();
    return !q || (u.full_name ?? '').toLowerCase().includes(q) || (u.email ?? '').toLowerCase().includes(q);
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Dealership Users</h1>
          <p className="text-sm text-muted-foreground">{dealers.length} active dealer{dealers.length !== 1 ? 's' : ''}</p>
        </div>
        <Button size="sm" onClick={() => setAssignDialog(true)}>
          <UserPlus className="w-4 h-4 mr-1.5" /> Assign Dealer Role
        </Button>
      </div>

      <Tabs defaultValue="dealers">
        <TabsList>
          <TabsTrigger value="dealers">Dealers ({dealers.length})</TabsTrigger>
          <TabsTrigger value="audit">Audit Log ({audit.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="dealers" className="pt-3 space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input placeholder="Search dealers…" value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
          </div>

          {loading ? (
            <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16 bg-muted rounded-xl" />)}</div>
          ) : filtered.length === 0 ? (
            <div className="py-16 text-center text-muted-foreground">
              <Building2 className="w-10 h-10 mx-auto text-muted-foreground/40 mb-3" />
              <p>No dealers found</p>
            </div>
          ) : (
            <div className="space-y-2">
              {filtered.map(dealer => (
                <Card key={dealer.id}>
                  <CardContent className="p-4 flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                      <Building2 className="w-5 h-5 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-medium text-sm">{dealer.dealer_profiles?.dealership_name ?? 'Unnamed Dealership'}</p>
                        {dealer.dealer_profiles?.is_suspended ? (
                          <Badge variant="destructive" className="text-[10px] px-1.5 py-0">Suspended</Badge>
                        ) : (
                          <Badge variant="secondary" className="text-[10px] px-1.5 py-0 bg-green-100 text-green-700">Active</Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">{dealer.email} {dealer.dealer_profiles?.city ? `· ${dealer.dealer_profiles.city}` : ''}</p>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <Button variant="ghost" size="icon" className="h-8 w-8" title="View activity" onClick={() => viewDealerLogs(dealer)}>
                        <Activity className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8" title={dealer.dealer_profiles?.is_suspended ? 'Reactivate' : 'Suspend'} onClick={() => toggleSuspend(dealer)}>
                        {dealer.dealer_profiles?.is_suspended ? <Shield className="w-4 h-4 text-green-600" /> : <ShieldOff className="w-4 h-4 text-amber-600" />}
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" title="Revoke role" onClick={() => revokeDealer(dealer.id)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="audit" className="pt-3">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="whitespace-nowrap">Action</TableHead>
                  <TableHead className="whitespace-nowrap">Target User</TableHead>
                  <TableHead className="whitespace-nowrap">Notes</TableHead>
                  <TableHead className="whitespace-nowrap">Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}><TableCell colSpan={4}><Skeleton className="h-8 bg-muted" /></TableCell></TableRow>
                  ))
                ) : audit.length === 0 ? (
                  <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground py-8">No audit records</TableCell></TableRow>
                ) : (
                  audit.map(a => (
                    <TableRow key={a.id}>
                      <TableCell className="whitespace-nowrap">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize ${
                          a.action === 'assign' ? 'bg-green-100 text-green-700' :
                          a.action === 'revoke' ? 'bg-red-100 text-red-700' :
                          a.action === 'suspend' ? 'bg-amber-100 text-amber-700' :
                          'bg-blue-100 text-blue-700'
                        }`}>{a.action}</span>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm">{a.target_user_id.slice(0, 8)}…</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{a.notes ?? '—'}</TableCell>
                      <TableCell className="whitespace-nowrap text-xs text-muted-foreground">{new Date(a.created_at).toLocaleString()}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
      </Tabs>

      {/* Assign Dialog */}
      <Dialog open={assignDialog} onOpenChange={setAssignDialog}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-md max-h-[90dvh] overflow-y-auto">
          <DialogHeader><DialogTitle>Assign Dealership Role</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <Label>Search User</Label>
              <Input placeholder="Search by name or email…" value={userSearch} onChange={e => setUserSearch(e.target.value)} className="mb-2" />
              <div className="border border-border rounded-lg max-h-40 overflow-y-auto">
                {filteredUsers.length === 0 ? (
                  <p className="p-3 text-sm text-muted-foreground">No regular users found</p>
                ) : (
                  filteredUsers.map(u => (
                    <button key={u.id} onClick={() => setSelectedUser(u.id)}
                      className={`w-full text-left px-3 py-2.5 hover:bg-muted transition-colors border-b border-border last:border-0 ${selectedUser === u.id ? 'bg-primary/5 border-l-2 border-l-primary' : ''}`}>
                      <p className="text-sm font-medium">{u.full_name ?? 'Unknown'}</p>
                      <p className="text-xs text-muted-foreground">{u.email}</p>
                    </button>
                  ))
                )}
              </div>
              {selectedUser && <p className="text-xs text-green-600 mt-1">✓ User selected</p>}
            </div>
            <div>
              <Label>Dealership Name *</Label>
              <Input value={dealerName} onChange={e => setDealerName(e.target.value)} placeholder="e.g. Lahore Premium Motors" />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t">
            <Button variant="outline" onClick={() => setAssignDialog(false)}>Cancel</Button>
            <Button onClick={assignDealer} disabled={saving || !selectedUser || !dealerName.trim()}>
              {saving ? 'Assigning…' : 'Assign Role'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Activity Logs Dialog */}
      <Dialog open={logsDialog} onOpenChange={setLogsDialog}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg max-h-[90dvh] overflow-y-auto">
          <DialogHeader><DialogTitle>{logsDealer} — Activity Log</DialogTitle></DialogHeader>
          <div className="space-y-2 py-2">
            {viewLogs === null ? (
              <div className="py-8 text-center text-muted-foreground">Loading…</div>
            ) : viewLogs.length === 0 ? (
              <div className="py-8 text-center text-muted-foreground">No activity logged</div>
            ) : (
              viewLogs.map(log => (
                <div key={log.id} className="flex items-center gap-3 p-2.5 rounded-lg border border-border">
                  <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center text-base shrink-0">
                    {log.action.includes('vehicle') ? '🚗' : log.action.includes('sale') ? '💰' : log.action.includes('quote') ? '📄' : '📋'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{ACTION_LABEL[log.action] ?? log.action}</p>
                    <p className="text-xs text-muted-foreground">{new Date(log.created_at).toLocaleString()}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
