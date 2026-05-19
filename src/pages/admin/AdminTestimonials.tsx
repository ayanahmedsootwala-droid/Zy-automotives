import React, { useState, useEffect } from 'react';
/**
 * AdminTestimonials — manage customer testimonials shown on the homepage.
 */
import { Plus, Pencil, Trash2, Star, GripVertical, Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Switch } from '@/components/ui/switch';
import { supabase } from '@/db/supabase';
import { toast } from 'sonner';

interface Testimonial {
  id: string;
  customer_name: string;
  customer_photo_url: string | null;
  testimonial_text: string;
  rating: number;
  display_order: number;
  is_visible: boolean;
}

const EMPTY: Omit<Testimonial, 'id'> = {
  customer_name: '',
  customer_photo_url: null,
  testimonial_text: '',
  rating: 5,
  display_order: 0,
  is_visible: true,
};

export default function AdminTestimonials() {
  const [list, setList] = useState<Testimonial[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Testimonial | null>(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('testimonials')
      .select('*')
      .order('display_order');
    if (data) setList(data as Testimonial[]);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const openAdd = () => { setEditing(null); setForm({ ...EMPTY, display_order: list.length }); setOpen(true); };
  const openEdit = (t: Testimonial) => { setEditing(t); setForm({ ...t }); setOpen(true); };

  const handleSave = async () => {
    if (!form.customer_name.trim() || !form.testimonial_text.trim()) {
      toast.error('Name and testimonial text are required');
      return;
    }
    setSaving(true);
    if (editing) {
      const { error } = await supabase.from('testimonials').update({ ...form, updated_at: new Date().toISOString() }).eq('id', editing.id);
      if (error) { toast.error('Failed to update'); } else { toast.success('Updated'); }
    } else {
      const { error } = await supabase.from('testimonials').insert(form);
      if (error) { toast.error('Failed to add'); } else { toast.success('Added'); }
    }
    setSaving(false);
    setOpen(false);
    load();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this testimonial?')) return;
    await supabase.from('testimonials').delete().eq('id', id);
    toast.success('Deleted');
    load();
  };

  const toggleVisibility = async (t: Testimonial) => {
    await supabase.from('testimonials').update({ is_visible: !t.is_visible }).eq('id', t.id);
    setList(l => l.map(x => x.id === t.id ? { ...x, is_visible: !x.is_visible } : x));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Testimonials</h1>
          <p className="text-muted-foreground text-sm mt-0.5">Manage customer reviews shown on the homepage.</p>
        </div>
        <Button onClick={openAdd} className="gap-2">
          <Plus className="w-4 h-4" /> Add Testimonial
        </Button>
      </div>

      {loading ? (
        <div className="grid gap-4">
          {[1, 2, 3].map(i => <div key={i} className="h-24 bg-muted rounded-xl animate-pulse" />)}
        </div>
      ) : list.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <Star className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-muted-foreground">No testimonials yet. Add your first one.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {list.map(t => (
            <Card key={t.id} className={!t.is_visible ? 'opacity-60' : ''}>
              <CardContent className="p-4 flex items-start gap-4">
                <GripVertical className="w-4 h-4 text-muted-foreground/40 mt-1 shrink-0 cursor-grab" />
                <Avatar className="w-10 h-10 shrink-0">
                  <AvatarImage src={t.customer_photo_url || ''} />
                  <AvatarFallback>{t.customer_name[0]}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="font-semibold text-sm">{t.customer_name}</span>
                    <div className="flex">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className={`w-3 h-3 ${i < t.rating ? 'fill-yellow-400 text-yellow-400' : 'text-muted-foreground/30'}`} />
                      ))}
                    </div>
                    {!t.is_visible && <Badge variant="secondary" className="text-xs">Hidden</Badge>}
                  </div>
                  <p className="text-sm text-muted-foreground line-clamp-2">{t.testimonial_text}</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => toggleVisibility(t)}>
                    {t.is_visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  </Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(t)}>
                    <Pencil className="w-3.5 h-3.5" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => handleDelete(t.id)}>
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Testimonial' : 'Add Testimonial'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Customer Name <span className="text-destructive">*</span></Label>
              <Input value={form.customer_name} onChange={e => setForm(f => ({ ...f, customer_name: e.target.value }))} placeholder="e.g. Ahmed Khan" />
            </div>
            <div className="space-y-1.5">
              <Label>Photo URL <span className="text-muted-foreground text-xs">(optional)</span></Label>
              <Input value={form.customer_photo_url || ''} onChange={e => setForm(f => ({ ...f, customer_photo_url: e.target.value || null }))} placeholder="https://…" />
            </div>
            <div className="space-y-1.5">
              <Label>Testimonial <span className="text-destructive">*</span></Label>
              <Textarea value={form.testimonial_text} onChange={e => setForm(f => ({ ...f, testimonial_text: e.target.value }))} rows={3} placeholder="What did the customer say…" />
            </div>
            <div className="space-y-1.5">
              <Label>Rating</Label>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map(n => (
                  <button key={n} onClick={() => setForm(f => ({ ...f, rating: n }))}>
                    <Star className={`w-6 h-6 transition-colors ${n <= form.rating ? 'fill-yellow-400 text-yellow-400' : 'text-muted-foreground/30 hover:text-yellow-300'}`} />
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Display Order</Label>
              <Input type="number" value={form.display_order} onChange={e => setForm(f => ({ ...f, display_order: Number(e.target.value) }))} className="w-24" />
            </div>
            <div className="flex items-center gap-3">
              <Switch checked={form.is_visible} onCheckedChange={v => setForm(f => ({ ...f, is_visible: v }))} id="vis" />
              <Label htmlFor="vis">Visible on homepage</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving}>{saving ? 'Saving…' : 'Save'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
