import React, { useEffect, useState } from 'react';
import { Plus, FileText, DollarSign, CheckCircle, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { supabase } from '@/db/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { formatPrice } from '@/components/cars/CarCard';
import type { DealerQuote, DealerSale } from '@/types/types';

const EMPTY_QUOTE = { customer_name: '', listed_price: '', offered_price: '', valid_until: '', notes: '', status: 'draft' as const };
const EMPTY_SALE = { customer_name: '', customer_email: '', customer_phone: '', sale_price: '', payment_status: 'pending' as const, sale_date: new Date().toISOString().split('T')[0], notes: '' };

const QUOTE_COLORS: Record<string, string> = {
  draft: 'bg-gray-100 text-gray-600',
  sent: 'bg-blue-100 text-blue-700',
  accepted: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-700',
  expired: 'bg-amber-100 text-amber-700',
};
const PAY_COLORS: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-700',
  partial: 'bg-blue-100 text-blue-700',
  paid: 'bg-green-100 text-green-700',
};

export default function DealerSales() {
  const { user } = useAuth();
  const [quotes, setQuotes] = useState<DealerQuote[]>([]);
  const [sales, setSales] = useState<DealerSale[]>([]);
  const [loading, setLoading] = useState(true);
  const [quoteDialogOpen, setQuoteDialogOpen] = useState(false);
  const [saleDialogOpen, setSaleDialogOpen] = useState(false);
  const [quoteForm, setQuoteForm] = useState(EMPTY_QUOTE);
  const [saleForm, setSaleForm] = useState(EMPTY_SALE);
  const [saving, setSaving] = useState(false);

  const fetchData = async () => {
    if (!user) return;
    const [q, s] = await Promise.all([
      supabase.from('dealer_quotes').select('*').eq('dealer_id', user.id).order('created_at', { ascending: false }),
      supabase.from('dealer_sales').select('*').eq('dealer_id', user.id).order('created_at', { ascending: false }),
    ]);
    setQuotes(Array.isArray(q.data) ? q.data as DealerQuote[] : []);
    setSales(Array.isArray(s.data) ? s.data as DealerSale[] : []);
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, [user]);

  const setQ = (k: string, v: unknown) => setQuoteForm(f => ({ ...f, [k]: v }));
  const setS = (k: string, v: unknown) => setSaleForm(f => ({ ...f, [k]: v }));

  const saveQuote = async () => {
    if (!user || !quoteForm.customer_name || !quoteForm.offered_price) { toast.error('Customer and offered price required'); return; }
    setSaving(true);
    const { error } = await supabase.from('dealer_quotes').insert({
      dealer_id: user.id, customer_name: quoteForm.customer_name,
      listed_price: Number(quoteForm.listed_price) || 0,
      offered_price: Number(quoteForm.offered_price),
      valid_until: quoteForm.valid_until || null, notes: quoteForm.notes || null,
      status: quoteForm.status,
    });
    setSaving(false);
    if (error) { toast.error('Failed to save quote'); return; }
    toast.success('Quote created'); setQuoteDialogOpen(false); setQuoteForm(EMPTY_QUOTE); fetchData();
    await supabase.from('dealer_activity_log').insert({ dealer_id: user.id, user_id: user.id, action: 'create_quote', entity_type: 'quote' });
  };

  const saveSale = async () => {
    if (!user || !saleForm.customer_name || !saleForm.sale_price) { toast.error('Customer and sale price required'); return; }
    setSaving(true);
    const { error } = await supabase.from('dealer_sales').insert({
      dealer_id: user.id, customer_name: saleForm.customer_name,
      customer_email: saleForm.customer_email || null, customer_phone: saleForm.customer_phone || null,
      sale_price: Number(saleForm.sale_price), payment_status: saleForm.payment_status,
      sale_date: saleForm.sale_date, notes: saleForm.notes || null,
    });
    setSaving(false);
    if (error) { toast.error('Failed to record sale'); return; }
    toast.success('Sale recorded'); setSaleDialogOpen(false); setSaleForm(EMPTY_SALE); fetchData();
    await supabase.from('dealer_activity_log').insert({ dealer_id: user.id, user_id: user.id, action: 'record_sale', entity_type: 'sale' });
  };

  const totalRevenue = sales.filter(s => s.payment_status === 'paid').reduce((sum, s) => sum + Number(s.sale_price), 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Sales & Quotes</h1>
          <p className="text-sm text-muted-foreground">Manage quotes and transactions</p>
        </div>
        <div className="flex gap-2 shrink-0">
          <Button variant="outline" size="sm" onClick={() => { setQuoteForm(EMPTY_QUOTE); setQuoteDialogOpen(true); }}>
            <FileText className="w-4 h-4 mr-1.5" /> New Quote
          </Button>
          <Button size="sm" onClick={() => { setSaleForm(EMPTY_SALE); setSaleDialogOpen(true); }}>
            <Plus className="w-4 h-4 mr-1.5" /> Record Sale
          </Button>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-3">
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Total Sales</p><p className="text-2xl font-bold mt-1">{sales.length}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Revenue (Paid)</p><p className="text-2xl font-bold mt-1 text-primary">{formatPrice(totalRevenue)}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Active Quotes</p><p className="text-2xl font-bold mt-1">{quotes.filter(q => q.status === 'sent').length}</p></CardContent></Card>
      </div>

      <Tabs defaultValue="sales">
        <TabsList>
          <TabsTrigger value="sales">Sales ({sales.length})</TabsTrigger>
          <TabsTrigger value="quotes">Quotes ({quotes.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="sales" className="pt-3 space-y-2">
          {loading ? (
            Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16 bg-muted rounded-xl" />)
          ) : sales.length === 0 ? (
            <div className="py-16 text-center text-muted-foreground">No sales recorded yet</div>
          ) : (
            sales.map(sale => (
              <Card key={sale.id}>
                <CardContent className="p-4 flex items-center gap-4">
                  <div className="w-9 h-9 rounded-full bg-green-50 flex items-center justify-center shrink-0">
                    <CheckCircle className="w-4 h-4 text-green-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm">{sale.customer_name}</p>
                    <p className="text-xs text-muted-foreground">{new Date(sale.sale_date).toLocaleDateString()} · {sale.customer_phone ?? sale.customer_email ?? ''}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-semibold text-sm">{formatPrice(sale.sale_price)}</p>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${PAY_COLORS[sale.payment_status] ?? ''}`}>{sale.payment_status}</span>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="quotes" className="pt-3 space-y-2">
          {loading ? (
            Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16 bg-muted rounded-xl" />)
          ) : quotes.length === 0 ? (
            <div className="py-16 text-center text-muted-foreground">No quotes created yet</div>
          ) : (
            quotes.map(quote => (
              <Card key={quote.id}>
                <CardContent className="p-4 flex items-center gap-4">
                  <div className="w-9 h-9 rounded-full bg-blue-50 flex items-center justify-center shrink-0">
                    <FileText className="w-4 h-4 text-blue-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm">{quote.customer_name}</p>
                    <p className="text-xs text-muted-foreground">
                      Listed: {formatPrice(quote.listed_price)} → Offered: {formatPrice(quote.offered_price)}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${QUOTE_COLORS[quote.status] ?? ''}`}>{quote.status}</span>
                    {quote.valid_until && <p className="text-[10px] text-muted-foreground mt-0.5">Until {new Date(quote.valid_until).toLocaleDateString()}</p>}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>

      {/* Quote Dialog */}
      <Dialog open={quoteDialogOpen} onOpenChange={setQuoteDialogOpen}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-md max-h-[90dvh] overflow-y-auto">
          <DialogHeader><DialogTitle>Create Quote</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2">
            <div><Label>Customer Name *</Label><Input value={quoteForm.customer_name} onChange={e => setQ('customer_name', e.target.value)} /></div>
            <div><Label>Listed Price (PKR)</Label><Input type="number" value={quoteForm.listed_price} onChange={e => setQ('listed_price', e.target.value)} /></div>
            <div><Label>Offered Price (PKR) *</Label><Input type="number" value={quoteForm.offered_price} onChange={e => setQ('offered_price', e.target.value)} /></div>
            <div><Label>Valid Until</Label><Input type="date" value={quoteForm.valid_until} onChange={e => setQ('valid_until', e.target.value)} /></div>
            <div><Label>Status</Label>
              <Select value={quoteForm.status} onValueChange={v => setQ('status', v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="sent">Sent</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div><Label>Notes</Label><Textarea value={quoteForm.notes} onChange={e => setQ('notes', e.target.value)} rows={2} /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t"><Button variant="outline" onClick={() => setQuoteDialogOpen(false)}>Cancel</Button><Button onClick={saveQuote} disabled={saving}>{saving ? 'Saving…' : 'Create'}</Button></div>
        </DialogContent>
      </Dialog>

      {/* Sale Dialog */}
      <Dialog open={saleDialogOpen} onOpenChange={setSaleDialogOpen}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-md max-h-[90dvh] overflow-y-auto">
          <DialogHeader><DialogTitle>Record Sale</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2">
            <div><Label>Customer Name *</Label><Input value={saleForm.customer_name} onChange={e => setS('customer_name', e.target.value)} /></div>
            <div><Label>Email</Label><Input type="email" value={saleForm.customer_email} onChange={e => setS('customer_email', e.target.value)} /></div>
            <div><Label>Phone</Label><Input value={saleForm.customer_phone} onChange={e => setS('customer_phone', e.target.value)} /></div>
            <div><Label>Sale Price (PKR) *</Label><Input type="number" value={saleForm.sale_price} onChange={e => setS('sale_price', e.target.value)} /></div>
            <div><Label>Sale Date</Label><Input type="date" value={saleForm.sale_date} onChange={e => setS('sale_date', e.target.value)} /></div>
            <div><Label>Payment Status</Label>
              <Select value={saleForm.payment_status} onValueChange={v => setS('payment_status', v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="partial">Partial</SelectItem>
                  <SelectItem value="paid">Paid</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div><Label>Notes</Label><Textarea value={saleForm.notes} onChange={e => setS('notes', e.target.value)} rows={2} /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t"><Button variant="outline" onClick={() => setSaleDialogOpen(false)}>Cancel</Button><Button onClick={saveSale} disabled={saving}>{saving ? 'Saving…' : 'Record Sale'}</Button></div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
