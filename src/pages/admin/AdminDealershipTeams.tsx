import React, { useState, useEffect, useCallback } from 'react';
import {
  Building2, Users, Shield, BarChart3, Plus, Trash2,
  Edit2, Search, RefreshCw, TrendingUp, Crown, ChevronDown
} from 'lucide-react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter
} from '@/components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle
} from '@/components/ui/alert-dialog';
import { supabase } from '@/db/supabase';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

/* ── Types ── */
interface DealerProfile {
  id: string;
  dealership_name: string;
  city: string | null;
  logo_url: string | null;
  is_suspended: boolean;
}

interface TeamMember {
  id: string;
  dealer_id: string;
  profile_id: string;
  role: 'owner' | 'manager' | 'sales' | 'staff';
  permissions: Record<string, boolean>;
  joined_at: string;
  profiles?: { full_name: string | null; email: string | null };
}

interface PerfRow {
  id: string;
  dealer_id: string;
  month: string;
  total_listings: number;
  active_listings: number;
  sold_listings: number;
  total_inquiries: number;
  avg_response_time_hours: number | null;
  total_revenue: number;
}

const ROLE_COLORS: Record<string, string> = {
  owner: 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800',
  manager: 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-800',
  sales: 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800',
  staff: 'bg-muted text-muted-foreground border-border',
};

const ROLE_PERMS: Record<string, Record<string, boolean>> = {
  owner: { view_listings: true, edit_listings: true, delete_listings: true, view_inquiries: true, respond_inquiries: true, view_analytics: true, manage_team: true },
  manager: { view_listings: true, edit_listings: true, delete_listings: false, view_inquiries: true, respond_inquiries: true, view_analytics: true, manage_team: false },
  sales: { view_listings: true, edit_listings: false, delete_listings: false, view_inquiries: true, respond_inquiries: true, view_analytics: false, manage_team: false },
  staff: { view_listings: true, edit_listings: false, delete_listings: false, view_inquiries: true, respond_inquiries: false, view_analytics: false, manage_team: false },
};

const PERM_LABELS: Record<string, string> = {
  view_listings: 'View Listings',
  edit_listings: 'Edit Listings',
  delete_listings: 'Delete Listings',
  view_inquiries: 'View Inquiries',
  respond_inquiries: 'Respond to Inquiries',
  view_analytics: 'View Analytics',
  manage_team: 'Manage Team',
};

/* ── Main component ── */
export default function AdminDealershipTeams() {
  const [dealers, setDealers] = useState<DealerProfile[]>([]);
  const [selectedDealer, setSelectedDealer] = useState<DealerProfile | null>(null);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [performance, setPerformance] = useState<PerfRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [memberLoading, setMemberLoading] = useState(false);
  const [searchDealers, setSearchDealers] = useState('');
  const [memberDialog, setMemberDialog] = useState(false);
  const [editingMember, setEditingMember] = useState<TeamMember | null>(null);
  const [deleteMember, setDeleteMember] = useState<TeamMember | null>(null);
  const [memberForm, setMemberForm] = useState({ profile_id: '', role: 'staff' as TeamMember['role'], permissions: { ...ROLE_PERMS.staff } });
  const [saving, setSaving] = useState(false);

  const loadDealers = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('dealer_profiles')
      .select('id,dealership_name,city,logo_url,is_suspended')
      .order('dealership_name')
      .limit(100);
    setDealers((data as DealerProfile[]) ?? []);
    setLoading(false);
  }, []);

  const loadMembers = useCallback(async (dealerId: string) => {
    setMemberLoading(true);
    const { data } = await supabase
      .from('dealership_team_members')
      .select('*, profiles!dealership_team_members_profile_id_fkey(full_name, email)')
      .eq('dealer_id', dealerId)
      .order('created_at');
    setMembers((data as TeamMember[]) ?? []);
    setMemberLoading(false);
  }, []);

  const loadPerformance = useCallback(async (dealerId: string) => {
    const { data } = await supabase
      .from('dealership_performance')
      .select('*')
      .eq('dealer_id', dealerId)
      .order('month', { ascending: false })
      .limit(6);
    setPerformance((data as PerfRow[]) ?? []);
  }, []);

  useEffect(() => { loadDealers(); }, [loadDealers]);

  const selectDealer = (d: DealerProfile) => {
    setSelectedDealer(d);
    loadMembers(d.id);
    loadPerformance(d.id);
  };

  const openAddMember = () => {
    setEditingMember(null);
    setMemberForm({ profile_id: '', role: 'staff', permissions: { ...ROLE_PERMS.staff } });
    setMemberDialog(true);
  };

  const openEditMember = (m: TeamMember) => {
    setEditingMember(m);
    setMemberForm({ profile_id: m.profile_id, role: m.role, permissions: { ...m.permissions } });
    setMemberDialog(true);
  };

  const handleRoleChange = (role: TeamMember['role']) => {
    setMemberForm(f => ({ ...f, role, permissions: { ...ROLE_PERMS[role] } }));
  };

  const togglePerm = (key: string) => {
    setMemberForm(f => ({ ...f, permissions: { ...f.permissions, [key]: !f.permissions[key] } }));
  };

  const handleSaveMember = async () => {
    if (!selectedDealer) return;
    if (!editingMember && !memberForm.profile_id.trim()) {
      toast.error('User ID (profile_id) is required.');
      return;
    }
    setSaving(true);
    if (editingMember) {
      const { error } = await supabase
        .from('dealership_team_members')
        .update({ role: memberForm.role, permissions: memberForm.permissions })
        .eq('id', editingMember.id);
      if (error) { toast.error('Failed to update member.'); setSaving(false); return; }
      toast.success('Member updated.');
    } else {
      const { error } = await supabase
        .from('dealership_team_members')
        .insert({ dealer_id: selectedDealer.id, profile_id: memberForm.profile_id.trim(), role: memberForm.role, permissions: memberForm.permissions });
      if (error) {
        if (error.code === '23505') toast.error('This user is already a team member.');
        else toast.error('Failed to add member. Check the User ID.');
        setSaving(false);
        return;
      }
      toast.success('Member added.');
    }
    setSaving(false);
    setMemberDialog(false);
    loadMembers(selectedDealer.id);
  };

  const handleDeleteMember = async () => {
    if (!deleteMember || !selectedDealer) return;
    const { error } = await supabase.from('dealership_team_members').delete().eq('id', deleteMember.id);
    if (error) { toast.error('Failed to remove member.'); return; }
    toast.success('Member removed.');
    setDeleteMember(null);
    loadMembers(selectedDealer.id);
  };

  const filteredDealers = dealers.filter(d =>
    d.dealership_name.toLowerCase().includes(searchDealers.toLowerCase()) ||
    (d.city ?? '').toLowerCase().includes(searchDealers.toLowerCase())
  );

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3">
          <Building2 className="w-6 h-6 text-primary" />
          <h1 className="text-2xl font-bold">Dealership Teams & RBAC</h1>
        </div>
        <Button variant="outline" size="sm" onClick={loadDealers} disabled={loading} className="gap-2 h-9">
          <RefreshCw className={cn('w-3.5 h-3.5', loading && 'animate-spin')} />
          Refresh
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* ── Dealer List ── */}
        <Card className="h-full flex flex-col">
          <CardHeader className="pb-3 shrink-0">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Building2 className="w-4 h-4 text-primary" /> Dealerships
            </CardTitle>
            <div className="relative mt-2">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search dealerships..."
                value={searchDealers}
                onChange={e => setSearchDealers(e.target.value)}
                className="pl-8 h-9 text-sm"
              />
            </div>
          </CardHeader>
          <CardContent className="flex-1 overflow-y-auto min-h-0 pr-2 space-y-1.5 pb-4">
            {loading ? Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-14 w-full rounded-lg" />) : (
              filteredDealers.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">No dealerships found.</p>
              ) : filteredDealers.map(d => (
                <button
                  key={d.id}
                  onClick={() => selectDealer(d)}
                  className={cn(
                    'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl border text-left transition-all',
                    selectedDealer?.id === d.id
                      ? 'border-primary/40 bg-primary/5'
                      : 'border-border hover:border-primary/20 hover:bg-muted/40'
                  )}
                >
                  <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center shrink-0 overflow-hidden">
                    {d.logo_url
                      ? <img src={d.logo_url} alt="" className="w-full h-full object-contain" />
                      : <Building2 className="w-4 h-4 text-muted-foreground" />
                    }
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{d.dealership_name}</p>
                    <p className="text-[11px] text-muted-foreground">{d.city ?? 'No city'}</p>
                  </div>
                  {d.is_suspended && <Badge variant="destructive" className="text-[10px] shrink-0">Suspended</Badge>}
                </button>
              ))
            )}
          </CardContent>
        </Card>

        {/* ── Team Panel ── */}
        <div className="lg:col-span-2 space-y-5">
          {!selectedDealer ? (
            <Card>
              <CardContent className="py-16 text-center text-muted-foreground">
                <Building2 className="w-10 h-10 mx-auto mb-3 opacity-20" />
                <p className="text-sm">Select a dealership to manage its team.</p>
              </CardContent>
            </Card>
          ) : (
            <Tabs defaultValue="team">
              <div className="flex items-center justify-between gap-3 flex-wrap mb-4">
                <div>
                  <h2 className="font-semibold">{selectedDealer.dealership_name}</h2>
                  <p className="text-xs text-muted-foreground">{selectedDealer.city ?? 'No city'}</p>
                </div>
                <TabsList>
                  <TabsTrigger value="team" className="gap-1.5">
                    <Users className="w-3.5 h-3.5" /> Team
                  </TabsTrigger>
                  <TabsTrigger value="performance" className="gap-1.5">
                    <BarChart3 className="w-3.5 h-3.5" /> Performance
                  </TabsTrigger>
                </TabsList>
              </div>

              {/* ── Team Members Tab ── */}
              <TabsContent value="team" className="space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-muted-foreground">{members.length} member{members.length !== 1 ? 's' : ''}</p>
                  <Button size="sm" onClick={openAddMember} className="gap-1.5 h-9">
                    <Plus className="w-3.5 h-3.5" /> Add Member
                  </Button>
                </div>

                {memberLoading ? (
                  <div className="space-y-2">
                    {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-16 w-full rounded-xl" />)}
                  </div>
                ) : members.length === 0 ? (
                  <Card>
                    <CardContent className="py-12 text-center text-muted-foreground">
                      <Users className="w-8 h-8 mx-auto mb-2 opacity-20" />
                      <p className="text-sm">No team members yet.</p>
                      <Button size="sm" variant="outline" className="mt-4 gap-1.5" onClick={openAddMember}>
                        <Plus className="w-3.5 h-3.5" /> Add First Member
                      </Button>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-2.5">
                    {members.map(m => (
                      <Card key={m.id}>
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                                {m.role === 'owner' ? <Crown className="w-4 h-4 text-amber-500" /> : <Users className="w-4 h-4 text-primary" />}
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <p className="text-sm font-medium">{m.profiles?.full_name ?? 'Unknown User'}</p>
                                  <Badge className={cn('text-[10px] border capitalize px-1.5 py-0 h-4', ROLE_COLORS[m.role])}>
                                    {m.role}
                                  </Badge>
                                </div>
                                <p className="text-xs text-muted-foreground">{m.profiles?.email ?? m.profile_id}</p>
                              </div>
                            </div>
                            <div className="flex gap-1 shrink-0">
                              <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => openEditMember(m)}>
                                <Edit2 className="w-3.5 h-3.5" />
                              </Button>
                              <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => setDeleteMember(m)}>
                                <Trash2 className="w-3.5 h-3.5" />
                              </Button>
                            </div>
                          </div>
                          {/* Permissions chips */}
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {Object.entries(m.permissions).filter(([, v]) => v).map(([k]) => (
                              <span key={k} className="text-[10px] bg-secondary px-2 py-0.5 rounded-full border border-border text-muted-foreground">
                                {PERM_LABELS[k] ?? k}
                              </span>
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </TabsContent>

              {/* ── Performance Tab ── */}
              <TabsContent value="performance" className="space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-muted-foreground">Last {performance.length} monthly snapshots</p>
                  <TrendingUp className="w-4 h-4 text-muted-foreground" />
                </div>
                {performance.length === 0 ? (
                  <Card>
                    <CardContent className="py-12 text-center text-muted-foreground">
                      <BarChart3 className="w-8 h-8 mx-auto mb-2 opacity-20" />
                      <p className="text-sm">No performance data available yet.</p>
                      <p className="text-xs mt-1">Data populates as monthly snapshots are recorded.</p>
                    </CardContent>
                  </Card>
                ) : (
                  <>
                    {/* Benchmark Chart */}
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-semibold flex items-center gap-2">
                          <BarChart3 className="w-4 h-4 text-primary" /> Monthly Performance Benchmark
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="w-full min-w-0 overflow-hidden">
                          <ResponsiveContainer width="100%" height={200}>
                            <BarChart
                              data={performance.map(p => ({
                                month: new Date(p.month).toLocaleDateString('en-PK', { month: 'short', year: '2-digit' }),
                                Listings: p.total_listings,
                                Sold: p.sold_listings,
                                Inquiries: p.total_inquiries,
                              }))}
                              margin={{ top: 4, right: 8, left: -20, bottom: 0 }}
                            >
                              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                              <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                              <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                              <Tooltip
                                contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px', fontSize: 12 }}
                                labelStyle={{ color: 'hsl(var(--foreground))', fontWeight: 600 }}
                              />
                              <Legend wrapperStyle={{ fontSize: 11 }} />
                              <Bar dataKey="Listings" fill="hsl(var(--muted-foreground))" radius={[3, 3, 0, 0]} />
                              <Bar dataKey="Sold" fill="hsl(var(--primary))" radius={[3, 3, 0, 0]} />
                              <Bar dataKey="Inquiries" fill="hsl(var(--primary) / 0.4)" radius={[3, 3, 0, 0]} />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Detail Table */}
                    <div className="overflow-x-auto rounded-xl border border-border">
                      <table className="w-full text-sm min-w-max">
                        <thead>
                          <tr className="border-b border-border bg-muted/40">
                            {['Month', 'Listings', 'Active', 'Sold', 'Inquiries', 'Avg Response', 'Revenue'].map(h => (
                              <th key={h} className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground whitespace-nowrap">{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {performance.map((p, i) => (
                            <tr key={p.id} className={cn('border-b border-border last:border-0', i % 2 === 0 && 'bg-muted/10')}>
                              <td className="px-4 py-3 font-medium whitespace-nowrap">
                                {new Date(p.month).toLocaleDateString('en-PK', { month: 'short', year: 'numeric' })}
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">{p.total_listings}</td>
                              <td className="px-4 py-3 whitespace-nowrap text-emerald-600 font-medium">{p.active_listings}</td>
                              <td className="px-4 py-3 whitespace-nowrap text-primary font-medium">{p.sold_listings}</td>
                              <td className="px-4 py-3 whitespace-nowrap">{p.total_inquiries}</td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                {p.avg_response_time_hours != null ? `${p.avg_response_time_hours.toFixed(1)}h` : '—'}
                              </td>
                              <td className="px-4 py-3 font-medium whitespace-nowrap">
                                {p.total_revenue > 0 ? `PKR ${p.total_revenue.toLocaleString()}` : '—'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </TabsContent>
            </Tabs>
          )}
        </div>
      </div>

      {/* ── Add/Edit Member Dialog ── */}
      <Dialog open={memberDialog} onOpenChange={setMemberDialog}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingMember ? 'Edit Team Member' : 'Add Team Member'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-5 py-2">
            {!editingMember && (
              <div className="space-y-1.5">
                <Label className="text-sm font-normal">User Profile ID *</Label>
                <Input
                  placeholder="Paste the user's profile UUID"
                  value={memberForm.profile_id}
                  onChange={e => setMemberForm(f => ({ ...f, profile_id: e.target.value }))}
                  className="font-mono text-xs h-10"
                />
                <p className="text-xs text-muted-foreground">Found in the Profiles table in admin.</p>
              </div>
            )}
            {editingMember && (
              <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-muted/50 border border-border">
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                  <Users className="w-3.5 h-3.5 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-medium">{editingMember.profiles?.full_name ?? 'User'}</p>
                  <p className="text-xs text-muted-foreground">{editingMember.profiles?.email}</p>
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <Label className="text-sm font-normal">Role</Label>
              <Select value={memberForm.role} onValueChange={v => handleRoleChange(v as TeamMember['role'])}>
                <SelectTrigger className="h-10">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="owner">Owner — Full access + team management</SelectItem>
                  <SelectItem value="manager">Manager — Edit + analytics, no team mgmt</SelectItem>
                  <SelectItem value="sales">Sales — View + respond to inquiries</SelectItem>
                  <SelectItem value="staff">Staff — Read-only access</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Separator />

            <div className="space-y-2.5">
              <p className="text-sm font-semibold">Custom Permissions</p>
              <p className="text-xs text-muted-foreground">Override default role permissions as needed.</p>
              <div className="space-y-2">
                {Object.entries(PERM_LABELS).map(([key, label]) => (
                  <div key={key} className="flex items-center justify-between py-1.5">
                    <Label className="text-sm font-normal cursor-pointer" htmlFor={`perm-${key}`}>{label}</Label>
                    <Switch
                      id={`perm-${key}`}
                      checked={!!memberForm.permissions[key]}
                      onCheckedChange={() => togglePerm(key)}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setMemberDialog(false)} className="h-10">Cancel</Button>
            <Button onClick={handleSaveMember} disabled={saving} className="h-10 gap-2">
              {saving && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
              {editingMember ? 'Save Changes' : 'Add Member'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Delete Confirmation ── */}
      <AlertDialog open={!!deleteMember} onOpenChange={open => !open && setDeleteMember(null)}>
        <AlertDialogContent className="max-w-[calc(100%-2rem)] md:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Team Member?</AlertDialogTitle>
            <AlertDialogDescription>
              Remove <strong>{deleteMember?.profiles?.full_name ?? 'this member'}</strong> from {selectedDealer?.dealership_name}?
              They will lose all dealership access immediately.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteMember} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
