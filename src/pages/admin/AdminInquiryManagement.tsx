import React, { useState, useEffect } from 'react';
/**
 * AdminInquiryManagement — view, filter, update status, and export all inquiries.
 */
import { Search, Download, Eye, MailCheck, X, MessageSquare, Filter } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { supabase } from '@/db/supabase';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

interface Inquiry {
  id: string;
  car_id: string | null;
  sender_name: string;
  sender_email: string;
  sender_phone: string | null;
  message: string;
  inquiry_type: string;
  status: string;
  created_at: string;
  cars?: { title: string } | null;
}

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  responded: 'bg-green-100 text-green-800 border-green-200',
  closed: 'bg-muted text-muted-foreground border-border',
};

export default function AdminInquiryManagement() {
  const [items, setItems] = useState<Inquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selected, setSelected] = useState<Inquiry | null>(null);

  const load = async () => {
    setLoading(true);
    const q = supabase
      .from('inquiries')
      .select('*, cars(title)')
      .order('created_at', { ascending: false });
    const { data } = await q;
    if (data) setItems(data as Inquiry[]);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const updateStatus = async (id: string, status: string) => {
    await supabase.from('inquiries').update({ status }).eq('id', id);
    setItems(l => l.map(x => x.id === id ? { ...x, status } : x));
    if (selected?.id === id) setSelected(s => s ? { ...s, status } : null);
    toast.success('Status updated');
  };

  const exportCSV = () => {
    const filtered = filtered_items();
    const header = 'Name,Email,Phone,Car,Message,Status,Date\n';
    const rows = filtered.map(i =>
      [i.sender_name, i.sender_email, i.sender_phone || '', i.cars?.title || '', `"${i.message.replace(/"/g, '""')}"`, i.status, new Date(i.created_at).toLocaleDateString()].join(',')
    ).join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'inquiries.csv'; a.click();
    URL.revokeObjectURL(url);
  };

  const filtered_items = () => items.filter(i => {
    const matchStatus = statusFilter === 'all' || i.status === statusFilter;
    const q = search.toLowerCase();
    const matchSearch = !q || i.sender_name.toLowerCase().includes(q) || i.sender_email.toLowerCase().includes(q) || (i.cars?.title || '').toLowerCase().includes(q);
    return matchStatus && matchSearch;
  });

  const shown = filtered_items();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold">Inquiry Management</h1>
          <p className="text-muted-foreground text-sm mt-0.5">{items.length} total inquiries</p>
        </div>
        <Button variant="outline" onClick={exportCSV} className="gap-2 shrink-0">
          <Download className="w-4 h-4" /> Export CSV
        </Button>
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name, email, car…" className="pl-9" />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-40 shrink-0">
            <Filter className="w-3.5 h-3.5 mr-2 text-muted-foreground" />
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="responded">Responded</SelectItem>
            <SelectItem value="closed">Closed</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <Card>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="whitespace-nowrap">Sender</TableHead>
                <TableHead className="whitespace-nowrap">Car</TableHead>
                <TableHead className="whitespace-nowrap">Type</TableHead>
                <TableHead className="whitespace-nowrap">Status</TableHead>
                <TableHead className="whitespace-nowrap">Date</TableHead>
                <TableHead className="whitespace-nowrap">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 6 }).map((_, j) => (
                      <TableCell key={j}><Skeleton className="h-4 w-20" /></TableCell>
                    ))}
                  </TableRow>
                ))
              ) : shown.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-12 text-muted-foreground">
                    <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-30" />
                    No inquiries found
                  </TableCell>
                </TableRow>
              ) : shown.map(item => (
                <TableRow key={item.id}>
                  <TableCell className="whitespace-nowrap">
                    <div className="font-medium text-sm">{item.sender_name}</div>
                    <div className="text-xs text-muted-foreground">{item.sender_email}</div>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-sm text-muted-foreground max-w-[160px] truncate">
                    {item.cars?.title || '—'}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    <Badge variant="secondary" className="text-xs capitalize">{item.inquiry_type}</Badge>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    <Badge className={cn('text-xs border capitalize', STATUS_COLORS[item.status] || 'bg-muted')}>{item.status}</Badge>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                    {new Date(item.created_at).toLocaleDateString()}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setSelected(item)} title="View">
                        <Eye className="w-3.5 h-3.5" />
                      </Button>
                      {item.status !== 'responded' && (
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-green-600" onClick={() => updateStatus(item.id, 'responded')} title="Mark Responded">
                          <MailCheck className="w-3.5 h-3.5" />
                        </Button>
                      )}
                      {item.status !== 'closed' && (
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground" onClick={() => updateStatus(item.id, 'closed')} title="Close">
                          <X className="w-3.5 h-3.5" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>

      {/* Detail dialog */}
      <Dialog open={!!selected} onOpenChange={v => !v && setSelected(null)}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg">
          <DialogHeader>
            <DialogTitle>Inquiry Details</DialogTitle>
          </DialogHeader>
          {selected && (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div><span className="text-muted-foreground text-xs">Name</span><p className="font-medium mt-0.5">{selected.sender_name}</p></div>
                <div><span className="text-muted-foreground text-xs">Email</span><p className="font-medium mt-0.5 break-all">{selected.sender_email}</p></div>
                <div><span className="text-muted-foreground text-xs">Phone</span><p className="font-medium mt-0.5">{selected.sender_phone || '—'}</p></div>
                <div><span className="text-muted-foreground text-xs">Car</span><p className="font-medium mt-0.5">{selected.cars?.title || '—'}</p></div>
                <div><span className="text-muted-foreground text-xs">Type</span><p className="font-medium mt-0.5 capitalize">{selected.inquiry_type}</p></div>
                <div><span className="text-muted-foreground text-xs">Date</span><p className="font-medium mt-0.5">{new Date(selected.created_at).toLocaleDateString()}</p></div>
              </div>
              <div>
                <span className="text-muted-foreground text-xs">Message</span>
                <p className="mt-1 p-3 bg-muted rounded-lg text-sm leading-relaxed">{selected.message}</p>
              </div>
              <div className="flex gap-2 pt-1">
                <Badge className={cn('border capitalize', STATUS_COLORS[selected.status] || 'bg-muted')}>{selected.status}</Badge>
                {selected.status === 'pending' && (
                  <Button size="sm" variant="outline" className="gap-1.5 h-7 text-xs" onClick={() => updateStatus(selected.id, 'responded')}>
                    <MailCheck className="w-3 h-3" /> Mark Responded
                  </Button>
                )}
                {selected.status !== 'closed' && (
                  <Button size="sm" variant="outline" className="gap-1.5 h-7 text-xs" onClick={() => updateStatus(selected.id, 'closed')}>
                    <X className="w-3 h-3" /> Close
                  </Button>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
