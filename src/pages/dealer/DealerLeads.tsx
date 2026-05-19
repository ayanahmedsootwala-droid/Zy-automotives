import React, { useEffect, useState } from 'react';
import { Plus, Search, MessageSquare, Phone, Mail, ChevronRight, Kanban, List } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { supabase } from '@/db/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import type { DealerLead, DealerLeadNote } from '@/types/types';

const STATUS_OPTS = ['new', 'contacted', 'qualified', 'converted', 'lost'] as const;
const STATUS_COLORS: Record<string, string> = {
  new: 'bg-blue-100 text-blue-700',
  contacted: 'bg-amber-100 text-amber-700',
  qualified: 'bg-purple-100 text-purple-700',
  converted: 'bg-green-100 text-green-700',
  lost: 'bg-red-100 text-red-700',
};
const STATUS_HEADER: Record<string, string> = {
  new: 'border-t-blue-500',
  contacted: 'border-t-amber-500',
  qualified: 'border-t-purple-500',
  converted: 'border-t-green-500',
  lost: 'border-t-red-400',
};

const EMPTY_LEAD = { customer_name: '', customer_email: '', customer_phone: '', source: 'inquiry', status: 'new' as const, notes: '' };

export default function DealerLeads() {
  const { user } = useAuth();
  const [leads, setLeads] = useState<DealerLead[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [viewMode, setViewMode] = useState<'list' | 'kanban'>('list');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editLead, setEditLead] = useState<DealerLead | null>(null);
  const [form, setForm] = useState(EMPTY_LEAD);
  const [saving, setSaving] = useState(false);
  const [selectedLead, setSelectedLead] = useState<DealerLead | null>(null);
  const [notes, setNotes] = useState<DealerLeadNote[]>([]);
  const [newNote, setNewNote] = useState('');
  const [detailOpen, setDetailOpen] = useState(false);

  const fetchLeads = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('dealer_leads')
      .select('*, cars(id,title,price,images)')
      .eq('dealer_id', user.id)
      .order('created_at', { ascending: false });
    setLeads(Array.isArray(data) ? data as DealerLead[] : []);
    setLoading(false);
  };

  useEffect(() => { fetchLeads(); }, [user]);

  const set = (key: string, value: unknown) => setForm(f => ({ ...f, [key]: value }));

  const handleSave = async () => {
    if (!user || !form.customer_name) { toast.error('Customer name required'); return; }
    setSaving(true);
    const payload = { ...form, dealer_id: user.id };
    const { error } = editLead
      ? await supabase.from('dealer_leads').update(form).eq('id', editLead.id)
      : await supabase.from('dealer_leads').insert(payload);
    setSaving(false);
    if (error) { toast.error('Failed to save lead'); return; }
    toast.success(editLead ? 'Lead updated' : 'Lead added');
    setDialogOpen(false);
    fetchLeads();
  };

  const openDetail = async (lead: DealerLead) => {
    setSelectedLead(lead);
    const { data } = await supabase.from('dealer_lead_notes').select('*').eq('lead_id', lead.id).order('created_at');
    setNotes(Array.isArray(data) ? data as DealerLeadNote[] : []);
    setDetailOpen(true);
  };

  const addNote = async () => {
    if (!newNote.trim() || !selectedLead || !user) return;
    const { error } = await supabase.from('dealer_lead_notes').insert({ lead_id: selectedLead.id, author_id: user.id, content: newNote });
    if (!error) {
      setNewNote('');
      const { data } = await supabase.from('dealer_lead_notes').select('*').eq('lead_id', selectedLead.id).order('created_at');
      setNotes(Array.isArray(data) ? data as DealerLeadNote[] : []);
    }
  };

  const updateStatus = async (leadId: string, status: string) => {
    await supabase.from('dealer_leads').update({ status }).eq('id', leadId);
    setLeads(ls => ls.map(l => l.id === leadId ? { ...l, status: status as DealerLead['status'] } : l));
    if (selectedLead?.id === leadId) setSelectedLead(l => l ? { ...l, status: status as DealerLead['status'] } : l);
  };

  const filtered = leads.filter(l => {
    const q = search.toLowerCase();
    const match = !q || l.customer_name.toLowerCase().includes(q) || (l.customer_email ?? '').toLowerCase().includes(q);
    return match && (statusFilter === 'all' || l.status === statusFilter);
  });

  const countByStatus = (s: string) => leads.filter(l => l.status === s).length;

  const KanbanBoard = () => (
    <div className="overflow-x-auto pb-2">
      <div className="flex gap-3 min-w-[900px]">
        {STATUS_OPTS.map(col => {
          const colLeads = leads.filter(l => {
            const q = search.toLowerCase();
            return (!q || l.customer_name.toLowerCase().includes(q)) && l.status === col;
          });
          return (
            <div key={col} className={`flex-1 min-w-[160px] rounded-xl border border-border border-t-4 ${STATUS_HEADER[col]} bg-card`}>
              <div className="px-3 py-2.5 border-b border-border flex items-center justify-between">
                <span className="text-xs font-semibold capitalize">{col}</span>
                <span className="text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded-full">{colLeads.length}</span>
              </div>
              <div className="p-2 space-y-2 min-h-[200px]">
                {colLeads.map(lead => (
                  <div
                    key={lead.id}
                    onClick={() => openDetail(lead)}
                    className="bg-background rounded-lg border border-border p-3 cursor-pointer hover:border-primary/40 hover:shadow-sm transition-all"
                  >
                    <p className="text-xs font-semibold truncate">{lead.customer_name}</p>
                    {lead.cars?.title && (
                      <p className="text-[10px] text-muted-foreground truncate mt-0.5">{lead.cars?.title}</p>
                    )}
                    <div className="flex items-center gap-2 mt-2">
                      {lead.customer_phone && <Phone className="w-3 h-3 text-muted-foreground" />}
                      {lead.customer_email && <Mail className="w-3 h-3 text-muted-foreground" />}
                      <span className="text-[10px] text-muted-foreground ml-auto">{new Date(lead.created_at).toLocaleDateString('en-PK', { month: 'short', day: 'numeric' })}</span>
                    </div>
                  </div>
                ))}
                {colLeads.length === 0 && (
                  <div className="flex items-center justify-center h-20 text-[11px] text-muted-foreground/50">No leads</div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Leads & Customers</h1>
          <p className="text-sm text-muted-foreground">{leads.length} total leads</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {/* View toggle */}
          <div className="flex items-center rounded-lg border border-border overflow-hidden">
            <button
              onClick={() => setViewMode('list')}
              className={`px-2.5 py-1.5 text-xs flex items-center gap-1.5 transition-colors ${viewMode === 'list' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'}`}
            >
              <List className="w-3.5 h-3.5" /> List
            </button>
            <button
              onClick={() => setViewMode('kanban')}
              className={`px-2.5 py-1.5 text-xs flex items-center gap-1.5 transition-colors ${viewMode === 'kanban' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'}`}
            >
              <Kanban className="w-3.5 h-3.5" /> Board
            </button>
          </div>
          <Button size="sm" onClick={() => { setEditLead(null); setForm(EMPTY_LEAD); setDialogOpen(true); }}>
            <Plus className="w-4 h-4 mr-1.5" /> Add Lead
          </Button>
        </div>
      </div>

      {/* Status summary */}
      <div className="grid grid-cols-3 md:grid-cols-5 gap-2">
        {STATUS_OPTS.map(s => (
          <button key={s} onClick={() => setStatusFilter(statusFilter === s ? 'all' : s)}
            className={`rounded-lg border p-3 text-center transition-colors ${statusFilter === s ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/30'}`}>
            <p className="text-xl font-bold">{countByStatus(s)}</p>
            <p className="text-[10px] text-muted-foreground capitalize mt-0.5">{s}</p>
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search leads…" value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            {STATUS_OPTS.map(s => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Leads list / kanban */}
      {loading ? (
        <div className="space-y-2">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-16 bg-muted rounded-xl" />)}</div>
      ) : viewMode === 'kanban' ? (
        <KanbanBoard />
      ) : filtered.length === 0 ? (
        <div className="py-16 text-center text-muted-foreground">No leads found</div>
      ) : (
        <div className="space-y-2">
          {filtered.map(lead => (
            <Card key={lead.id} className="hover:border-primary/30 transition-colors cursor-pointer" onClick={() => openDetail(lead)}>
              <CardContent className="p-4 flex items-center gap-4">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                  <span className="text-sm font-semibold text-primary">{lead.customer_name.charAt(0)}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-medium text-sm">{lead.customer_name}</p>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[lead.status] ?? ''}`}>{lead.status}</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5 truncate">
                    {lead.cars?.title ?? 'General inquiry'} · {new Date(lead.created_at).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {lead.customer_phone && <Phone className="w-4 h-4 text-muted-foreground" />}
                  {lead.customer_email && <Mail className="w-4 h-4 text-muted-foreground" />}
                  <ChevronRight className="w-4 h-4 text-muted-foreground" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Lead Detail Dialog */}
      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-xl max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{selectedLead?.customer_name}</DialogTitle>
          </DialogHeader>
          {selectedLead && (
            <Tabs defaultValue="info">
              <TabsList className="w-full">
                <TabsTrigger value="info" className="flex-1">Info</TabsTrigger>
                <TabsTrigger value="notes" className="flex-1">Notes</TabsTrigger>
              </TabsList>
              <TabsContent value="info" className="space-y-4 pt-3">
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div><p className="text-xs text-muted-foreground">Email</p><p className="font-medium">{selectedLead.customer_email ?? '—'}</p></div>
                  <div><p className="text-xs text-muted-foreground">Phone</p><p className="font-medium">{selectedLead.customer_phone ?? '—'}</p></div>
                  <div><p className="text-xs text-muted-foreground">Source</p><p className="font-medium capitalize">{selectedLead.source}</p></div>
                  <div><p className="text-xs text-muted-foreground">Created</p><p className="font-medium">{new Date(selectedLead.created_at).toLocaleDateString()}</p></div>
                  {selectedLead.cars && <div className="col-span-2"><p className="text-xs text-muted-foreground">Interested In</p><p className="font-medium">{selectedLead.cars.title}</p></div>}
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Update Status</Label>
                  <div className="flex gap-2 flex-wrap mt-1.5">
                    {STATUS_OPTS.map(s => (
                      <button key={s} onClick={() => updateStatus(selectedLead.id, s)}
                        className={`text-xs px-3 py-1.5 rounded-lg border capitalize transition-colors ${selectedLead.status === s ? 'border-primary bg-primary text-primary-foreground' : 'border-border hover:border-primary/40'}`}>
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
                {selectedLead.notes && (
                  <div><p className="text-xs text-muted-foreground">Notes</p><p className="text-sm mt-1 bg-muted/50 rounded-lg p-3">{selectedLead.notes}</p></div>
                )}
              </TabsContent>
              <TabsContent value="notes" className="pt-3 space-y-3">
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {notes.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No notes yet</p>}
                  {notes.map(n => (
                    <div key={n.id} className="bg-muted/50 rounded-lg p-3">
                      <p className="text-sm">{n.content}</p>
                      <p className="text-[10px] text-muted-foreground mt-1">{new Date(n.created_at).toLocaleString()}</p>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Textarea value={newNote} onChange={e => setNewNote(e.target.value)} placeholder="Add a note…" rows={2} className="flex-1" />
                  <Button size="sm" onClick={addNote} className="self-end">Add</Button>
                </div>
              </TabsContent>
            </Tabs>
          )}
        </DialogContent>
      </Dialog>

      {/* Add Lead Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-md max-h-[90dvh] overflow-y-auto">
          <DialogHeader><DialogTitle>Add Lead</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2">
            <div><Label>Customer Name *</Label><Input value={form.customer_name} onChange={e => set('customer_name', e.target.value)} /></div>
            <div><Label>Email</Label><Input type="email" value={form.customer_email} onChange={e => set('customer_email', e.target.value)} /></div>
            <div><Label>Phone</Label><Input value={form.customer_phone} onChange={e => set('customer_phone', e.target.value)} /></div>
            <div><Label>Source</Label>
              <Select value={form.source} onValueChange={v => set('source', v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="inquiry">Website Inquiry</SelectItem>
                  <SelectItem value="phone">Phone Call</SelectItem>
                  <SelectItem value="walk_in">Walk-in</SelectItem>
                  <SelectItem value="referral">Referral</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div><Label>Notes</Label><Textarea value={form.notes} onChange={e => set('notes', e.target.value)} rows={2} /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-border">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving}>{saving ? 'Saving…' : 'Add Lead'}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
