import { useState } from "react";
import { useGetTechniques, useCreateTechnique, useDeleteTechnique, Technique } from "@workspace/api-client-react";
import { BookOpen, Plus, Trash2, Crosshair } from "lucide-react";
import { Dialog, Input, Textarea, Select, Button } from "@/components/ui/DialogComponents";
import { getCategoryColor, getCategoryLabel } from "@/lib/utils";
import { useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";

export default function Techniques() {
  const { data: techniques, isLoading } = useGetTechniques();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [filter, setFilter] = useState<string>("all");

  const categories = ["takedown", "scramble", "top_control", "bottom_defense", "tie_up", "leg_attack", "counter"];

  const filtered = techniques?.filter(t => filter === "all" || t.category === filter) || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-black uppercase italic">Arsenal</h1>
          <p className="text-muted-foreground text-sm">Techniques learned and success rates.</p>
        </div>
        <Button onClick={() => setIsAddOpen(true)} className="w-full sm:w-auto">
          <Plus className="w-5 h-5 mr-2" /> Add Move
        </Button>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
        <button 
          onClick={() => setFilter("all")}
          className={`whitespace-nowrap px-4 py-2 rounded-full text-sm font-bold transition-colors ${filter === "all" ? "bg-foreground text-background" : "bg-secondary text-muted-foreground hover:text-foreground"}`}
        >
          All
        </button>
        {categories.map(cat => (
          <button 
            key={cat}
            onClick={() => setFilter(cat)}
            className={`whitespace-nowrap px-4 py-2 rounded-full text-sm font-bold transition-colors ${filter === cat ? "bg-foreground text-background" : "bg-secondary text-muted-foreground hover:text-foreground"}`}
          >
            {getCategoryLabel(cat)}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="grid md:grid-cols-2 gap-4">
          {[1,2,3,4].map(i => <div key={i} className="h-40 bg-card rounded-2xl animate-pulse" />)}
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          <AnimatePresence>
            {filtered.map(tech => (
              <TechniqueCard key={tech.id} technique={tech} />
            ))}
          </AnimatePresence>
        </div>
      )}

      <AddTechniqueDialog open={isAddOpen} onOpenChange={setIsAddOpen} />
    </div>
  );
}

function TechniqueCard({ technique }: { technique: Technique }) {
  const deleteMutation = useDeleteTechnique();
  const queryClient = useQueryClient();

  const handleDelete = () => {
    if(confirm("Delete this technique?")) {
      deleteMutation.mutate({ id: technique.id }, {
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/techniques"] })
      });
    }
  };

  return (
    <motion.div 
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="bg-card border border-border/50 rounded-2xl p-5 group hover:border-primary/30 transition-all hover:shadow-xl hover:shadow-primary/5"
    >
      <div className="flex justify-between items-start mb-3">
        <div>
          <span className={`px-2 py-0.5 rounded text-xs font-bold uppercase tracking-wider border mb-2 inline-block ${getCategoryColor(technique.category)}`}>
            {getCategoryLabel(technique.category)}
          </span>
          <h3 className="text-xl font-bold text-foreground leading-tight">{technique.name}</h3>
        </div>
        <button onClick={handleDelete} className="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg transition-colors opacity-0 group-hover:opacity-100">
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      <div className="flex items-center gap-6 mt-4">
        {technique.repsInSparring !== null && (
          <div>
            <div className="text-xs text-muted-foreground uppercase font-bold mb-1">Live Reps</div>
            <div className="text-xl font-display font-bold">{technique.repsInSparring}</div>
          </div>
        )}
        
        {technique.successRate !== null && (
          <div className="flex-1">
            <div className="flex justify-between text-xs text-muted-foreground uppercase font-bold mb-1">
              <span>Success Rate</span>
              <span className={technique.successRate > 70 ? "text-accent" : "text-primary"}>{technique.successRate}%</span>
            </div>
            <div className="h-2 bg-secondary rounded-full overflow-hidden">
              <div 
                className={`h-full rounded-full ${technique.successRate > 70 ? "bg-accent" : "bg-primary"}`} 
                style={{ width: `${technique.successRate}%` }} 
              />
            </div>
          </div>
        )}
      </div>

      {technique.notes && (
        <p className="mt-4 text-sm text-muted-foreground bg-secondary/50 p-3 rounded-xl border border-border/50">
          {technique.notes}
        </p>
      )}
    </motion.div>
  );
}

function AddTechniqueDialog({ open, onOpenChange }: { open: boolean, onOpenChange: (o: boolean) => void }) {
  const [formData, setFormData] = useState({
    name: "",
    category: "takedown" as any,
    date: new Date().toISOString().split('T')[0],
    repsInSparring: 0,
    successRate: 0,
    notes: ""
  });

  const createMutation = useCreateTechnique();
  const queryClient = useQueryClient();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate({ data: formData }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["/api/techniques"] });
        onOpenChange(false);
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <div className="mb-4">
        <h2 className="text-2xl font-display font-bold">Add Technique</h2>
      </div>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Move Name</label>
          <Input required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="e.g. Fireman's Carry, Granby Roll" />
        </div>
        
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Category</label>
            <Select 
              value={formData.category} 
              onChange={v => setFormData({...formData, category: v as any})}
              options={[
                {label: 'Takedown', value: 'takedown'},
                {label: 'Scramble', value: 'scramble'},
                {label: 'Top Control', value: 'top_control'},
                {label: 'Bottom Defense', value: 'bottom_defense'},
                {label: 'Tie Up', value: 'tie_up'},
                {label: 'Leg Attack', value: 'leg_attack'},
                {label: 'Counter', value: 'counter'},
              ]}
            />
          </div>
          <div>
            <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Date Learned</label>
            <Input type="date" required value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} />
          </div>
          <div>
            <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Live Reps Hit</label>
            <Input type="number" value={formData.repsInSparring} onChange={e => setFormData({...formData, repsInSparring: parseInt(e.target.value)})} />
          </div>
          <div>
            <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Success %</label>
            <Input type="number" max="100" min="0" value={formData.successRate} onChange={e => setFormData({...formData, successRate: parseInt(e.target.value)})} />
          </div>
        </div>

        <div>
          <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Key Details / Cues</label>
          <Textarea value={formData.notes} onChange={e => setFormData({...formData, notes: e.target.value})} placeholder="Keep head up, drive through the hips..." />
        </div>

        <Button type="submit" className="w-full mt-2" disabled={createMutation.isPending}>
          {createMutation.isPending ? "Adding..." : "Add to Arsenal"}
        </Button>
      </form>
    </Dialog>
  );
}
