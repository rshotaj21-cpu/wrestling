import { useState } from "react";
import { useGetSessions, useCreateSession, useDeleteSession, useUpdateSession, Session } from "@workspace/api-client-react";
import { Plus, Trash2, Dumbbell, Star, Calendar as CalendarIcon, Clock, Edit2 } from "lucide-react";
import { Dialog, Input, Textarea, Select, Button } from "@/components/ui/DialogComponents";
import { formatDate } from "@/lib/utils";
import { useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";

export default function Sessions() {
  const { data: sessions, isLoading } = useGetSessions();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editSession, setEditSession] = useState<Session | null>(null);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-black uppercase italic">Training Log</h1>
          <p className="text-muted-foreground text-sm">Track your progress and reflect on your sessions.</p>
        </div>
        <Button onClick={() => setIsAddOpen(true)} className="w-full sm:w-auto">
          <Plus className="w-5 h-5 mr-2" /> Log Session
        </Button>
      </div>

      {isLoading ? (
        <div className="animate-pulse space-y-4">
          {[1,2,3].map(i => <div key={i} className="h-32 bg-card rounded-2xl" />)}
        </div>
      ) : (
        <div className="grid gap-4">
          <AnimatePresence>
            {sessions?.map(session => (
              <SessionCard key={session.id} session={session} onEdit={() => setEditSession(session)} />
            ))}
            {sessions?.length === 0 && (
              <div className="text-center py-12 text-muted-foreground bg-card/50 rounded-3xl border border-border/50 border-dashed">
                <Dumbbell className="w-12 h-12 mx-auto mb-4 opacity-20" />
                <p>No sessions logged yet. Get on the mat!</p>
              </div>
            )}
          </AnimatePresence>
        </div>
      )}

      <SessionDialog open={isAddOpen} onOpenChange={setIsAddOpen} />
      {editSession && <SessionDialog open={!!editSession} onOpenChange={() => setEditSession(null)} existing={editSession} />}
    </div>
  );
}

function SessionCard({ session, onEdit }: { session: Session; onEdit: () => void }) {
  const deleteMutation = useDeleteSession();
  const queryClient = useQueryClient();

  const handleDelete = () => {
    if (confirm("Delete this session?")) {
      deleteMutation.mutate({ id: session.id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ["/api/sessions"] });
          queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
        }
      });
    }
  };

  const typeColors: Record<string, string> = {
    training: "bg-blue-500/10 text-blue-400 border-blue-500/20",
    drilling: "bg-purple-500/10 text-purple-400 border-purple-500/20",
    competition_prep: "bg-orange-500/10 text-orange-400 border-orange-500/20",
    technique: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="bg-card border border-border/50 rounded-2xl p-5 hover:border-primary/30 transition-colors group relative overflow-hidden"
    >
      <div className="flex justify-between items-start mb-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className={`px-2 py-0.5 rounded text-xs font-bold uppercase tracking-wider border ${typeColors[session.sessionType] || ''}`}>
              {session.sessionType.replace('_', ' ')}
            </span>
            <div className="flex text-yellow-500">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className={`w-3.5 h-3.5 ${i < session.rating ? 'fill-current' : 'opacity-20'}`} />
              ))}
            </div>
          </div>
          <h3 className="text-xl font-bold">{session.title}</h3>
        </div>
        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button onClick={onEdit} className="p-2 text-muted-foreground hover:text-foreground hover:bg-white/5 rounded-lg transition-colors">
            <Edit2 className="w-4 h-4" />
          </button>
          <button onClick={handleDelete} className="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg transition-colors">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex gap-4 text-sm text-muted-foreground mb-4">
        <span className="flex items-center gap-1.5"><CalendarIcon className="w-4 h-4" /> {formatDate(session.date)}</span>
        <span className="flex items-center gap-1.5"><Clock className="w-4 h-4" /> {session.durationMinutes} min</span>
      </div>

      {(session.wentWell || session.needsWork) && (
        <div className="grid sm:grid-cols-2 gap-4 pt-4 border-t border-border/30">
          {session.wentWell && (
            <div>
              <div className="text-xs font-bold text-emerald-400 uppercase mb-1">Went Well</div>
              <p className="text-sm text-muted-foreground">{session.wentWell}</p>
            </div>
          )}
          {session.needsWork && (
            <div>
              <div className="text-xs font-bold text-orange-400 uppercase mb-1">Needs Work</div>
              <p className="text-sm text-muted-foreground">{session.needsWork}</p>
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
}

function SessionDialog({ open, onOpenChange, existing }: { open: boolean; onOpenChange: (o: boolean) => void; existing?: Session }) {
  const [formData, setFormData] = useState({
    title: existing?.title || "",
    date: existing?.date || new Date().toISOString().split('T')[0],
    durationMinutes: existing?.durationMinutes || 90,
    rating: existing?.rating || 3,
    sessionType: (existing?.sessionType || "training") as any,
    wentWell: existing?.wentWell || "",
    needsWork: existing?.needsWork || "",
    notes: existing?.notes || "",
  });

  const createMutation = useCreateSession();
  const updateMutation = useUpdateSession();
  const queryClient = useQueryClient();

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["/api/sessions"] });
    queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
    onOpenChange(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (existing) {
      updateMutation.mutate({ id: existing.id, data: formData }, { onSuccess: invalidate });
    } else {
      createMutation.mutate({ data: formData }, { onSuccess: invalidate });
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <div className="mb-4">
        <h2 className="text-2xl font-display font-bold">{existing ? "Edit Session" : "Log Session"}</h2>
        <p className="text-sm text-muted-foreground">Record your training details.</p>
      </div>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Title</label>
          <Input required value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} placeholder="e.g. Open Mat, Takedown Drills" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Date</label>
            <Input type="date" required value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} />
          </div>
          <div>
            <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Duration (min)</label>
            <Input type="number" required value={formData.durationMinutes} onChange={e => setFormData({...formData, durationMinutes: parseInt(e.target.value)})} />
          </div>
          <div>
            <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Type</label>
            <Select
              value={formData.sessionType}
              onChange={v => setFormData({...formData, sessionType: v as any})}
              options={[
                {label: 'Training', value: 'training'},
                {label: 'Drilling', value: 'drilling'},
                {label: 'Comp Prep', value: 'competition_prep'},
                {label: 'Technique', value: 'technique'},
              ]}
            />
          </div>
          <div>
            <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Rating</label>
            <Select
              value={formData.rating.toString()}
              onChange={v => setFormData({...formData, rating: parseInt(v)})}
              options={['1','2','3','4','5'].map(n => ({label: `${n} Star${n === '1' ? '' : 's'}`, value: n}))}
            />
          </div>
        </div>
        <div>
          <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">What went well?</label>
          <Textarea value={formData.wentWell} onChange={e => setFormData({...formData, wentWell: e.target.value})} placeholder="Hit my single leg setup perfectly..." />
        </div>
        <div>
          <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">What needs work?</label>
          <Textarea value={formData.needsWork} onChange={e => setFormData({...formData, needsWork: e.target.value})} placeholder="Got stuck under bottom pressure..." />
        </div>
        <Button type="submit" className="w-full mt-2" disabled={isPending}>
          {isPending ? "Saving..." : existing ? "Save Changes" : "Save Session"}
        </Button>
      </form>
    </Dialog>
  );
}
