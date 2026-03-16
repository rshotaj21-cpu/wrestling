import { useState } from "react";
import { useGetSparringSessions, useCreateSparringSession, useDeleteSparringSession, SparringSession } from "@workspace/api-client-react";
import { Swords, Plus, Trash2, Activity, Clock } from "lucide-react";
import { Dialog, Input, Textarea, Select, Button } from "@/components/ui/DialogComponents";
import { formatDate } from "@/lib/utils";
import { useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";

export default function Sparring() {
  const { data: sessions, isLoading } = useGetSparringSessions();
  const [isAddOpen, setIsAddOpen] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-black uppercase italic">Sparring Logs</h1>
          <p className="text-muted-foreground text-sm">Track your live rolls and gas tank.</p>
        </div>
        <Button onClick={() => setIsAddOpen(true)} className="w-full sm:w-auto bg-accent text-accent-foreground hover:bg-accent/90 shadow-accent/20">
          <Plus className="w-5 h-5 mr-2" /> Log Sparring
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
              <SparringCard key={session.id} session={session} />
            ))}
          </AnimatePresence>
        </div>
      )}

      <AddSparringDialog open={isAddOpen} onOpenChange={setIsAddOpen} />
    </div>
  );
}

function SparringCard({ session }: { session: SparringSession }) {
  const deleteMutation = useDeleteSparringSession();
  const queryClient = useQueryClient();

  const handleDelete = () => {
    if(confirm("Delete this log?")) {
      deleteMutation.mutate({ id: session.id }, {
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/sparring"] })
      });
    }
  };

  return (
    <motion.div 
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="bg-card border border-border/50 rounded-2xl p-5 hover:border-accent/30 transition-colors group"
    >
      <div className="flex justify-between items-start mb-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-accent/10 text-accent flex items-center justify-center font-display font-bold text-xl">
            {session.rounds}
          </div>
          <div>
            <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
              Rounds <span className="text-sm font-normal text-muted-foreground">{formatDate(session.date)}</span>
            </h3>
            <p className="text-sm text-muted-foreground">{session.roundDurationSeconds / 60} min per round</p>
          </div>
        </div>
        <button onClick={handleDelete} className="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg transition-colors opacity-0 group-hover:opacity-100">
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      <div className="flex gap-6 mb-4">
        <div className="flex flex-col">
          <span className="text-xs font-bold text-muted-foreground uppercase flex items-center gap-1"><Activity className="w-3 h-3"/> Endurance</span>
          <div className="flex mt-1 text-accent">
            {[...Array(5)].map((_, i) => (
              <div key={i} className={`w-6 h-2 mr-1 rounded-sm ${i < session.enduranceRating ? 'bg-current' : 'bg-muted'}`} />
            ))}
          </div>
        </div>
        <div className="flex flex-col">
          <span className="text-xs font-bold text-muted-foreground uppercase flex items-center gap-1"><Swords className="w-3 h-3"/> Performance</span>
          <div className="flex mt-1 text-primary">
            {[...Array(5)].map((_, i) => (
              <div key={i} className={`w-6 h-2 mr-1 rounded-sm ${i < session.roundsRating ? 'bg-current' : 'bg-muted'}`} />
            ))}
          </div>
        </div>
      </div>

      {(session.wentWell || session.needsWork) && (
        <div className="grid sm:grid-cols-2 gap-4 mt-4 pt-4 border-t border-border/30">
          {session.wentWell && (
            <div className="bg-emerald-500/5 p-3 rounded-xl border border-emerald-500/10">
              <div className="text-xs font-bold text-emerald-400 uppercase mb-1">Worked Well</div>
              <p className="text-sm text-muted-foreground">{session.wentWell}</p>
            </div>
          )}
          {session.needsWork && (
            <div className="bg-orange-500/5 p-3 rounded-xl border border-orange-500/10">
              <div className="text-xs font-bold text-orange-400 uppercase mb-1">Exposed Flaws</div>
              <p className="text-sm text-muted-foreground">{session.needsWork}</p>
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
}

function AddSparringDialog({ open, onOpenChange }: { open: boolean, onOpenChange: (o: boolean) => void }) {
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    rounds: 5,
    roundDurationSeconds: 300,
    enduranceRating: 3,
    roundsRating: 3,
    wentWell: "",
    needsWork: ""
  });

  const createMutation = useCreateSparringSession();
  const queryClient = useQueryClient();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate({ data: formData }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["/api/sparring"] });
        queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
        onOpenChange(false);
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <div className="mb-4">
        <h2 className="text-2xl font-display font-bold">Log Sparring</h2>
      </div>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Date</label>
            <Input type="date" required value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} />
          </div>
          <div>
            <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Rounds</label>
            <Input type="number" required value={formData.rounds} onChange={e => setFormData({...formData, rounds: parseInt(e.target.value)})} />
          </div>
          <div>
            <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Min per round</label>
            <Input type="number" required value={formData.roundDurationSeconds / 60} onChange={e => setFormData({...formData, roundDurationSeconds: parseInt(e.target.value) * 60})} />
          </div>
          <div>
            <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Endurance (1-5)</label>
            <Select 
              value={formData.enduranceRating.toString()} 
              onChange={v => setFormData({...formData, enduranceRating: parseInt(v)})}
              options={['1','2','3','4','5'].map(n => ({label: n, value: n}))}
            />
          </div>
          <div>
            <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Performance (1-5)</label>
            <Select 
              value={formData.roundsRating.toString()} 
              onChange={v => setFormData({...formData, roundsRating: parseInt(v)})}
              options={['1','2','3','4','5'].map(n => ({label: n, value: n}))}
            />
          </div>
        </div>
        
        <div>
          <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">What worked?</label>
          <Textarea value={formData.wentWell} onChange={e => setFormData({...formData, wentWell: e.target.value})} />
        </div>
        <div>
          <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">What got exposed?</label>
          <Textarea value={formData.needsWork} onChange={e => setFormData({...formData, needsWork: e.target.value})} />
        </div>

        <Button type="submit" className="w-full mt-2 bg-accent text-accent-foreground hover:bg-accent/90" disabled={createMutation.isPending}>
          {createMutation.isPending ? "Saving..." : "Save Log"}
        </Button>
      </form>
    </Dialog>
  );
}
