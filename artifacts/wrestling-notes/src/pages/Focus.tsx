import { useState, useEffect } from "react";
import { useGetFocusSessions, useCreateFocusSession, useDeleteFocusSession, useUpdateFocusSession, FocusSession } from "@workspace/api-client-react";
import { Target, Play, Square, Plus, Trash2, CheckCircle2 } from "lucide-react";
import { Dialog, Input, Textarea, Select, Button } from "@/components/ui/DialogComponents";
import { useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";

export default function Focus() {
  const { data: sessions, isLoading } = useGetFocusSessions();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [activeTimerId, setActiveTimerId] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState(0);

  const queryClient = useQueryClient();
  const updateMutation = useUpdateFocusSession();

  // Timer logic
  useEffect(() => {
    let interval: any = null;
    if (activeTimerId !== null && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft(t => t - 1);
      }, 1000);
    } else if (timeLeft === 0 && activeTimerId !== null) {
      // Timer finished
      const session = sessions?.find(s => s.id === activeTimerId);
      if (session) {
        updateMutation.mutate({ id: session.id, data: { ...session, progress: 'completed' as any } }, {
          onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/focus"] })
        });
      }
      setActiveTimerId(null);
      alert("Drill completed!");
    }
    return () => clearInterval(interval);
  }, [activeTimerId, timeLeft]);

  const toggleTimer = (session: FocusSession) => {
    if (activeTimerId === session.id) {
      setActiveTimerId(null);
    } else {
      setActiveTimerId(session.id);
      setTimeLeft(session.durationMinutes * 60);
      if (session.progress === 'planned') {
        updateMutation.mutate({ id: session.id, data: { ...session, progress: 'in_progress' as any } }, {
          onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/focus"] })
        });
      }
    }
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="space-y-6">
      <div className="relative rounded-3xl overflow-hidden bg-card border border-border/50 p-6 md:p-10 box-glow mb-8">
        <div className="absolute inset-0 z-0">
          <img 
            src={`${import.meta.env.BASE_URL}images/focus-bg.png`} 
            alt="Focus background" 
            className="w-full h-full object-cover opacity-30 mix-blend-color-dodge"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-card via-transparent to-transparent" />
        </div>
        
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-6">
          <div>
            <h1 className="text-4xl md:text-5xl font-display font-black uppercase italic text-white flex items-center gap-3">
              <Target className="w-10 h-10 text-accent" /> Hyper Focus
            </h1>
            <p className="text-muted-foreground mt-2 max-w-md">Isolate movements. Grind reps. Build muscle memory.</p>
          </div>
          <Button onClick={() => setIsAddOpen(true)} className="w-full md:w-auto bg-accent text-accent-foreground hover:bg-accent/90 shadow-accent/20">
            <Plus className="w-5 h-5 mr-2" /> New Drill
          </Button>
        </div>
      </div>

      {activeTimerId !== null && (
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-primary text-primary-foreground rounded-3xl p-8 text-center shadow-2xl shadow-primary/30 border border-white/20 relative overflow-hidden"
        >
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-white/20 via-transparent to-transparent opacity-50 pulse-slow" />
          <h2 className="text-xl font-bold uppercase tracking-widest opacity-80 mb-2 relative z-10">Active Drill</h2>
          <div className="text-8xl md:text-9xl font-display font-black tracking-tighter tabular-nums text-glow relative z-10">
            {formatTime(timeLeft)}
          </div>
          <Button 
            variant="outline" 
            className="mt-6 border-white/30 hover:bg-white/20 text-white relative z-10"
            onClick={() => setActiveTimerId(null)}
          >
            <Square className="w-4 h-4 mr-2 fill-current" /> Stop Drill
          </Button>
        </motion.div>
      )}

      <div className="grid md:grid-cols-2 gap-4">
        <AnimatePresence>
          {sessions?.map(session => (
            <motion.div 
              key={session.id}
              layout
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className={`bg-card border rounded-2xl p-5 relative overflow-hidden transition-colors ${activeTimerId === session.id ? 'border-primary shadow-lg shadow-primary/10' : 'border-border/50 hover:border-border'}`}
            >
              <div className="flex justify-between items-start mb-3">
                <h3 className="text-xl font-bold text-foreground">{session.techniqueName}</h3>
                <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider ${
                  session.progress === 'completed' ? 'bg-accent/20 text-accent' : 
                  session.progress === 'in_progress' ? 'bg-primary/20 text-primary' : 
                  'bg-secondary text-muted-foreground'
                }`}>
                  {session.progress.replace('_', ' ')}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-4 mb-5 pb-5 border-b border-border/30 text-center">
                <div>
                  <div className="text-xs text-muted-foreground font-bold uppercase mb-1">Target</div>
                  <div className="text-xl font-display font-bold text-foreground">{session.targetReps}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground font-bold uppercase mb-1">Done</div>
                  <div className="text-xl font-display font-bold text-foreground">{session.completedReps}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground font-bold uppercase mb-1">Time</div>
                  <div className="text-xl font-display font-bold text-foreground">{session.durationMinutes}m</div>
                </div>
              </div>

              {session.drillMethod && <p className="text-sm text-muted-foreground mb-4 line-clamp-2">{session.drillMethod}</p>}

              <div className="flex gap-2">
                <Button 
                  onClick={() => toggleTimer(session)}
                  className="flex-1 bg-secondary text-foreground hover:bg-white/10"
                >
                  {activeTimerId === session.id ? <><Square className="w-4 h-4 mr-2" /> Stop</> : <><Play className="w-4 h-4 mr-2" /> Start Drill</>}
                </Button>
                {session.progress !== 'completed' && (
                  <Button 
                    variant="outline" 
                    className="flex-1 border-accent/20 text-accent hover:bg-accent/10"
                    onClick={() => {
                      updateMutation.mutate({ id: session.id, data: { ...session, progress: 'completed' as any, completedReps: session.targetReps } }, {
                        onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/focus"] })
                      });
                    }}
                  >
                    <CheckCircle2 className="w-4 h-4 mr-2" /> Finish
                  </Button>
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <AddFocusDialog open={isAddOpen} onOpenChange={setIsAddOpen} />
    </div>
  );
}

function AddFocusDialog({ open, onOpenChange }: { open: boolean, onOpenChange: (o: boolean) => void }) {
  const [formData, setFormData] = useState({
    techniqueName: "",
    targetReps: 50,
    completedReps: 0,
    durationMinutes: 10,
    drillMethod: "",
    progress: "planned" as any,
    date: new Date().toISOString().split('T')[0]
  });

  const createMutation = useCreateFocusSession();
  const queryClient = useQueryClient();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate({ data: formData }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["/api/focus"] });
        queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
        onOpenChange(false);
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <div className="mb-4">
        <h2 className="text-2xl font-display font-bold">New Focus Drill</h2>
      </div>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Technique Focus</label>
          <Input required value={formData.techniqueName} onChange={e => setFormData({...formData, techniqueName: e.target.value})} placeholder="e.g. High Crotch Finish" />
        </div>
        
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Target Reps</label>
            <Input type="number" required value={formData.targetReps} onChange={e => setFormData({...formData, targetReps: parseInt(e.target.value)})} />
          </div>
          <div>
            <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Duration (min)</label>
            <Input type="number" required value={formData.durationMinutes} onChange={e => setFormData({...formData, durationMinutes: parseInt(e.target.value)})} />
          </div>
        </div>

        <div>
          <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Drill Method / Constraints</label>
          <Textarea value={formData.drillMethod} onChange={e => setFormData({...formData, drillMethod: e.target.value})} placeholder="e.g. Partner gives 50% resistance on finish only..." />
        </div>

        <Button type="submit" className="w-full mt-2 bg-accent text-accent-foreground hover:bg-accent/90" disabled={createMutation.isPending}>
          {createMutation.isPending ? "Creating..." : "Set Target"}
        </Button>
      </form>
    </Dialog>
  );
}
