import React, { useEffect, useState } from 'react';
import { Plus, Send, Calendar, Clock, CheckCircle, Circle, Trash2 } from 'lucide-react';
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
import type { DealerTask, DealerAppointment } from '@/types/types';

const EMPTY_TASK = { title: '', description: '', due_at: '', priority: 'medium' as const };
const EMPTY_APT = { customer_name: '', customer_phone: '', type: 'test_drive' as const, scheduled_at: '', notes: '' };

const PRIORITY_COLORS: Record<string, string> = {
  high: 'bg-red-100 text-red-700', medium: 'bg-amber-100 text-amber-700', low: 'bg-green-100 text-green-700',
};
const APT_TYPE_LABEL: Record<string, string> = { test_drive: 'Test Drive', inspection: 'Inspection', meeting: 'Meeting', other: 'Other' };
const APT_STATUS_COLORS: Record<string, string> = { scheduled: 'bg-blue-100 text-blue-700', completed: 'bg-green-100 text-green-700', cancelled: 'bg-red-100 text-red-700' };

export default function DealerCommunication() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<DealerTask[]>([]);
  const [appointments, setAppointments] = useState<DealerAppointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [taskDialog, setTaskDialog] = useState(false);
  const [aptDialog, setAptDialog] = useState(false);
  const [taskForm, setTaskForm] = useState(EMPTY_TASK);
  const [aptForm, setAptForm] = useState(EMPTY_APT);
  const [saving, setSaving] = useState(false);

  const fetchData = async () => {
    if (!user) return;
    const [t, a] = await Promise.all([
      supabase.from('dealer_tasks').select('*').eq('dealer_id', user.id).order('due_at', { ascending: true }),
      supabase.from('dealer_appointments').select('*').eq('dealer_id', user.id).order('scheduled_at', { ascending: true }),
    ]);
    setTasks(Array.isArray(t.data) ? t.data as DealerTask[] : []);
    setAppointments(Array.isArray(a.data) ? a.data as DealerAppointment[] : []);
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, [user]);

  const setT = (k: string, v: unknown) => setTaskForm(f => ({ ...f, [k]: v }));
  const setA = (k: string, v: unknown) => setAptForm(f => ({ ...f, [k]: v }));

  const saveTask = async () => {
    if (!user || !taskForm.title) { toast.error('Title required'); return; }
    setSaving(true);
    await supabase.from('dealer_tasks').insert({ dealer_id: user.id, ...taskForm, due_at: taskForm.due_at || null, description: taskForm.description || null });
    setSaving(false); toast.success('Task created'); setTaskDialog(false); setTaskForm(EMPTY_TASK); fetchData();
    await supabase.from('dealer_activity_log').insert({ dealer_id: user.id, user_id: user.id, action: 'create_task', entity_type: 'task' });
  };

  const toggleTask = async (task: DealerTask) => {
    await supabase.from('dealer_tasks').update({ is_completed: !task.is_completed }).eq('id', task.id);
    setTasks(ts => ts.map(t => t.id === task.id ? { ...t, is_completed: !t.is_completed } : t));
  };

  const deleteTask = async (id: string) => {
    await supabase.from('dealer_tasks').delete().eq('id', id);
    setTasks(ts => ts.filter(t => t.id !== id));
  };

  const saveApt = async () => {
    if (!user || !aptForm.customer_name || !aptForm.scheduled_at) { toast.error('Customer name and date required'); return; }
    setSaving(true);
    await supabase.from('dealer_appointments').insert({ dealer_id: user.id, ...aptForm, customer_phone: aptForm.customer_phone || null, notes: aptForm.notes || null });
    setSaving(false); toast.success('Appointment scheduled'); setAptDialog(false); setAptForm(EMPTY_APT); fetchData();
    await supabase.from('dealer_activity_log').insert({ dealer_id: user.id, user_id: user.id, action: 'schedule_appointment', entity_type: 'appointment' });
  };

  const updateAptStatus = async (id: string, status: string) => {
    await supabase.from('dealer_appointments').update({ status }).eq('id', id);
    setAppointments(as => as.map(a => a.id === id ? { ...a, status: status as DealerAppointment['status'] } : a));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Tasks & Appointments</h1>
          <p className="text-sm text-muted-foreground">Manage your schedule</p>
        </div>
        <div className="flex gap-2 shrink-0">
          <Button variant="outline" size="sm" onClick={() => { setTaskForm(EMPTY_TASK); setTaskDialog(true); }}>
            <CheckCircle className="w-4 h-4 mr-1.5" /> Add Task
          </Button>
          <Button size="sm" onClick={() => { setAptForm(EMPTY_APT); setAptDialog(true); }}>
            <Calendar className="w-4 h-4 mr-1.5" /> Schedule
          </Button>
        </div>
      </div>

      <Tabs defaultValue="tasks">
        <TabsList>
          <TabsTrigger value="tasks">Tasks ({tasks.filter(t => !t.is_completed).length} pending)</TabsTrigger>
          <TabsTrigger value="appointments">Appointments ({appointments.filter(a => a.status === 'scheduled').length} upcoming)</TabsTrigger>
        </TabsList>

        <TabsContent value="tasks" className="pt-3 space-y-2">
          {loading ? (
            Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-14 bg-muted rounded-xl" />)
          ) : tasks.length === 0 ? (
            <div className="py-16 text-center text-muted-foreground">No tasks yet</div>
          ) : (
            tasks.map(task => (
              <Card key={task.id} className={task.is_completed ? 'opacity-60' : ''}>
                <CardContent className="p-3 flex items-center gap-3">
                  <button onClick={() => toggleTask(task)} className="shrink-0">
                    {task.is_completed
                      ? <CheckCircle className="w-5 h-5 text-green-500" />
                      : <Circle className="w-5 h-5 text-muted-foreground" />}
                  </button>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-medium ${task.is_completed ? 'line-through text-muted-foreground' : ''}`}>{task.title}</p>
                    {task.due_at && (
                      <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                        <Clock className="w-3 h-3" /> Due {new Date(task.due_at).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium shrink-0 ${PRIORITY_COLORS[task.priority] ?? ''}`}>{task.priority}</span>
                  <button onClick={() => deleteTask(task.id)} className="shrink-0 text-muted-foreground hover:text-destructive transition-colors">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="appointments" className="pt-3 space-y-2">
          {loading ? (
            Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16 bg-muted rounded-xl" />)
          ) : appointments.length === 0 ? (
            <div className="py-16 text-center text-muted-foreground">No appointments scheduled</div>
          ) : (
            appointments.map(apt => (
              <Card key={apt.id}>
                <CardContent className="p-4 flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 flex flex-col items-center justify-center shrink-0">
                    <Calendar className="w-4 h-4 text-blue-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm">{apt.customer_name}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {APT_TYPE_LABEL[apt.type]} · {new Date(apt.scheduled_at).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${APT_STATUS_COLORS[apt.status] ?? ''}`}>{apt.status}</span>
                    {apt.status === 'scheduled' && (
                      <div className="flex gap-1">
                        <button onClick={() => updateAptStatus(apt.id, 'completed')} className="text-[10px] px-1.5 py-0.5 rounded border text-green-600 border-green-200 hover:bg-green-50">Done</button>
                        <button onClick={() => updateAptStatus(apt.id, 'cancelled')} className="text-[10px] px-1.5 py-0.5 rounded border text-red-600 border-red-200 hover:bg-red-50">Cancel</button>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>

      {/* Task Dialog */}
      <Dialog open={taskDialog} onOpenChange={setTaskDialog}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-md">
          <DialogHeader><DialogTitle>Create Task</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2">
            <div><Label>Title *</Label><Input value={taskForm.title} onChange={e => setT('title', e.target.value)} /></div>
            <div><Label>Description</Label><Textarea value={taskForm.description} onChange={e => setT('description', e.target.value)} rows={2} /></div>
            <div><Label>Due Date</Label><Input type="datetime-local" value={taskForm.due_at} onChange={e => setT('due_at', e.target.value)} /></div>
            <div><Label>Priority</Label>
              <Select value={taskForm.priority} onValueChange={v => setT('priority', v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t"><Button variant="outline" onClick={() => setTaskDialog(false)}>Cancel</Button><Button onClick={saveTask} disabled={saving}>{saving ? 'Saving…' : 'Create'}</Button></div>
        </DialogContent>
      </Dialog>

      {/* Appointment Dialog */}
      <Dialog open={aptDialog} onOpenChange={setAptDialog}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-md">
          <DialogHeader><DialogTitle>Schedule Appointment</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2">
            <div><Label>Customer Name *</Label><Input value={aptForm.customer_name} onChange={e => setA('customer_name', e.target.value)} /></div>
            <div><Label>Customer Phone</Label><Input value={aptForm.customer_phone} onChange={e => setA('customer_phone', e.target.value)} /></div>
            <div><Label>Type</Label>
              <Select value={aptForm.type} onValueChange={v => setA('type', v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="test_drive">Test Drive</SelectItem>
                  <SelectItem value="inspection">Inspection</SelectItem>
                  <SelectItem value="meeting">Meeting</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div><Label>Date & Time *</Label><Input type="datetime-local" value={aptForm.scheduled_at} onChange={e => setA('scheduled_at', e.target.value)} /></div>
            <div><Label>Notes</Label><Textarea value={aptForm.notes} onChange={e => setA('notes', e.target.value)} rows={2} /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t"><Button variant="outline" onClick={() => setAptDialog(false)}>Cancel</Button><Button onClick={saveApt} disabled={saving}>{saving ? 'Saving…' : 'Schedule'}</Button></div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
