import { useState } from "react";
import { useGetTechniques, useCreateTechnique, useDeleteTechnique, useUpdateTechnique, Technique } from "@workspace/api-client-react";
import { BookOpen, Plus, Trash2, Medal, Edit2, TrendingUp, TrendingDown, Award, Video, ExternalLink, ChevronDown, ChevronUp, ListChecks, StickyNote } from "lucide-react";
import { Dialog, Input, Textarea, Select, Button } from "@/components/ui/DialogComponents";
import { useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";

const CATEGORIES = [
  { value: "neutral",        label: "Neutral",        color: "text-orange-400",  bg: "bg-orange-400/10",  border: "border-orange-400/20" },
  { value: "top",            label: "Top",             color: "text-blue-400",    bg: "bg-blue-400/10",    border: "border-blue-400/20" },
  { value: "bottom",         label: "Bottom",          color: "text-purple-400",  bg: "bg-purple-400/10",  border: "border-purple-400/20" },
  { value: "tie_up",         label: "Tie Up",          color: "text-yellow-400",  bg: "bg-yellow-400/10",  border: "border-yellow-400/20" },
  { value: "takedown",       label: "Takedown",        color: "text-orange-400",  bg: "bg-orange-400/10",  border: "border-orange-400/20" },
  { value: "scramble",       label: "Scramble",        color: "text-green-400",   bg: "bg-green-400/10",   border: "border-green-400/20" },
  { value: "top_control",    label: "Top Control",     color: "text-blue-400",    bg: "bg-blue-400/10",    border: "border-blue-400/20" },
  { value: "bottom_defense", label: "Bottom Defense",  color: "text-purple-400",  bg: "bg-purple-400/10",  border: "border-purple-400/20" },
  { value: "leg_attack",     label: "Leg Attack",      color: "text-red-400",     bg: "bg-red-400/10",     border: "border-red-400/20" },
  { value: "counter",        label: "Counter",         color: "text-teal-400",    bg: "bg-teal-400/10",    border: "border-teal-400/20" },
];

const getCatMeta = (cat: string) => CATEGORIES.find(c => c.value === cat) || CATEGORIES[0];

const leftBorderColor = (color: string) =>
  color.includes("orange") ? "#fb923c" :
  color.includes("blue")   ? "#60a5fa" :
  color.includes("purple") ? "#c084fc" :
  color.includes("yellow") ? "#facc15" :
  color.includes("green")  ? "#4ade80" :
  color.includes("red")    ? "#f87171" :
  color.includes("teal")   ? "#2dd4bf" : "#fb923c";

export default function Techniques() {
  const { data: techniques, isLoading } = useGetTechniques();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editTech, setEditTech] = useState<Technique | null>(null);
  const [filter, setFilter] = useState<string>("all");
  const [view, setView] = useState<"library" | "leaderboard">("library");

  const filtered = techniques?.filter(t => filter === "all" || t.category === filter) || [];

  const ranked = [...(techniques || [])]
    .filter(t => t.successRate !== null && t.successRate !== undefined)
    .sort((a, b) => (b.successRate || 0) - (a.successRate || 0));

  const topMove      = ranked[0];
  const bottomMove   = ranked[ranked.length - 1];
  const mostAttempted = [...(techniques || [])].sort((a, b) => (b.repsInSparring || 0) - (a.repsInSparring || 0))[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-black uppercase italic flex items-center gap-2">
            <BookOpen className="w-8 h-8 text-primary" /> Arsenal
          </h1>
          <p className="text-muted-foreground text-sm">Techniques, breakdowns and success rates.</p>
        </div>
        <Button onClick={() => setIsAddOpen(true)} className="w-full sm:w-auto">
          <Plus className="w-5 h-5 mr-2" /> Add Technique
        </Button>
      </div>

      {/* Highlights */}
      {techniques && techniques.length > 1 && (
        <div className="grid grid-cols-3 gap-3">
          {topMove && (
            <div className="bg-green-400/10 border border-green-400/20 rounded-2xl p-3">
              <div className="flex items-center gap-1 mb-1">
                <TrendingUp className="w-3.5 h-3.5 text-green-400" />
                <span className="text-[10px] font-bold uppercase text-green-400">Best Move</span>
              </div>
              <div className="font-bold text-sm truncate">{topMove.name}</div>
              <div className="text-green-400 font-black text-lg">{topMove.successRate}%</div>
            </div>
          )}
          {mostAttempted && (
            <div className="bg-primary/10 border border-primary/20 rounded-2xl p-3">
              <div className="flex items-center gap-1 mb-1">
                <Award className="w-3.5 h-3.5 text-primary" />
                <span className="text-[10px] font-bold uppercase text-primary">Most Used</span>
              </div>
              <div className="font-bold text-sm truncate">{mostAttempted.name}</div>
              <div className="text-primary font-black text-lg">{mostAttempted.repsInSparring} reps</div>
            </div>
          )}
          {bottomMove && bottomMove.id !== topMove?.id && (
            <div className="bg-orange-400/10 border border-orange-400/20 rounded-2xl p-3">
              <div className="flex items-center gap-1 mb-1">
                <TrendingDown className="w-3.5 h-3.5 text-orange-400" />
                <span className="text-[10px] font-bold uppercase text-orange-400">Needs Work</span>
              </div>
              <div className="font-bold text-sm truncate">{bottomMove.name}</div>
              <div className="text-orange-400 font-black text-lg">{bottomMove.successRate}%</div>
            </div>
          )}
        </div>
      )}

      {/* View toggle */}
      <div className="flex rounded-xl border border-border/50 overflow-hidden w-fit">
        <button
          onClick={() => setView("library")}
          className={`px-4 py-2 text-sm font-bold transition-colors ${view === "library" ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:bg-white/5"}`}
        >
          Library
        </button>
        <button
          onClick={() => setView("leaderboard")}
          className={`px-4 py-2 text-sm font-bold transition-colors flex items-center gap-1.5 ${view === "leaderboard" ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:bg-white/5"}`}
        >
          <Medal className="w-3.5 h-3.5" /> Shot Leaderboard
        </button>
      </div>

      {view === "leaderboard" ? (
        <div className="space-y-3">
          {ranked.length === 0 ? (
            <div className="text-center py-10 text-muted-foreground bg-card/50 rounded-2xl border border-dashed border-border/50">
              <Medal className="w-10 h-10 mx-auto mb-3 opacity-20" />
              <p>Add techniques with success rates to see your leaderboard.</p>
            </div>
          ) : (
            ranked.map((tech, i) => {
              const meta = getCatMeta(tech.category);
              const medals = ["🥇", "🥈", "🥉"];
              return (
                <motion.div
                  key={tech.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.04 }}
                  className="bg-card border border-border/50 rounded-2xl p-4 flex items-center gap-4 hover:border-primary/30 transition-colors"
                >
                  <div className="text-2xl font-display font-black w-10 text-center shrink-0">
                    {i < 3 ? medals[i] : <span className="text-lg text-muted-foreground">#{i+1}</span>}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded border ${meta.color} ${meta.bg} ${meta.border}`}>
                        {meta.label}
                      </span>
                      <h3 className="font-bold truncate">{tech.name}</h3>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="flex-1 h-2 bg-secondary/50 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${i === 0 ? "bg-green-400" : i === 1 ? "bg-blue-400" : i === 2 ? "bg-yellow-400" : "bg-primary"}`}
                          style={{ width: `${tech.successRate}%` }}
                        />
                      </div>
                      <span className="text-sm font-black text-foreground shrink-0">{tech.successRate}%</span>
                    </div>
                    {tech.repsInSparring !== null && (
                      <p className="text-xs text-muted-foreground mt-0.5">{tech.repsInSparring} live attempts</p>
                    )}
                  </div>
                </motion.div>
              );
            })
          )}
        </div>
      ) : (
        <>
          {/* Category filter */}
          <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
            <button onClick={() => setFilter("all")} className={`whitespace-nowrap px-4 py-2 rounded-full text-sm font-bold transition-colors ${filter === "all" ? "bg-foreground text-background" : "bg-secondary text-muted-foreground hover:text-foreground"}`}>All</button>
            {CATEGORIES.map(cat => (
              <button key={cat.value} onClick={() => setFilter(cat.value)} className={`whitespace-nowrap px-4 py-2 rounded-full text-sm font-bold transition-colors ${filter === cat.value ? `${cat.bg.replace("/10","")}/80 ${cat.color}` : "bg-secondary text-muted-foreground hover:text-foreground"}`}>
                {cat.label}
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
                  <TechniqueCard key={tech.id} technique={tech} onEdit={() => setEditTech(tech)} />
                ))}
              </AnimatePresence>
              {filtered.length === 0 && (
                <div className="col-span-2 text-center py-12 text-muted-foreground bg-card/50 rounded-3xl border border-dashed border-border/50">
                  <BookOpen className="w-12 h-12 mx-auto mb-4 opacity-20" />
                  <p>No techniques in this category yet.</p>
                </div>
              )}
            </div>
          )}
        </>
      )}

      <TechniqueDialog open={isAddOpen} onOpenChange={setIsAddOpen} />
      {editTech && <TechniqueDialog open={!!editTech} onOpenChange={() => setEditTech(null)} existing={editTech} />}
    </div>
  );
}

function TechniqueCard({ technique, onEdit }: { technique: Technique; onEdit: () => void }) {
  const deleteMutation = useDeleteTechnique();
  const queryClient = useQueryClient();
  const meta = getCatMeta(technique.category);
  const [showBreakdown, setShowBreakdown] = useState(false);

  const handleDelete = () => {
    if (confirm("Delete this technique?")) {
      deleteMutation.mutate({ id: technique.id }, {
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/techniques"] })
      });
    }
  };

  const successRate = technique.successRate;
  const attempts = technique.repsInSparring || 0;
  const finishes = successRate !== null && successRate !== undefined ? Math.round(attempts * (successRate / 100)) : null;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="bg-card border-l-4 border border-border/50 rounded-2xl p-5 group hover:border-primary/30 transition-all"
      style={{ borderLeftColor: leftBorderColor(meta.color) }}
    >
      {/* Header */}
      <div className="flex justify-between items-start mb-3">
        <div className="flex-1 min-w-0 pr-2">
          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border mb-2 inline-block ${meta.color} ${meta.bg} ${meta.border}`}>
            {meta.label}
          </span>
          <h3 className="text-xl font-bold leading-tight">{technique.name}</h3>
        </div>
        <div className="flex gap-1">
          {technique.videoUrl && (
            <a href={technique.videoUrl} target="_blank" rel="noopener noreferrer"
              className="p-2 text-blue-400 hover:text-blue-300 hover:bg-blue-400/10 rounded-lg transition-colors"
              title="Watch technique video"
            >
              <Video className="w-4 h-4" />
            </a>
          )}
          <button onClick={onEdit} className="p-2 text-muted-foreground hover:text-foreground hover:bg-white/5 rounded-lg opacity-60 hover:opacity-100 transition-all">
            <Edit2 className="w-4 h-4" />
          </button>
          <button onClick={handleDelete} className="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg opacity-60 hover:opacity-100 transition-all">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Stats row */}
      {attempts > 0 && (
        <div className="grid grid-cols-3 gap-3 mb-4 pb-4 border-b border-border/30 text-center">
          <div>
            <div className="text-[10px] font-bold uppercase text-muted-foreground mb-0.5">Attempts</div>
            <div className="text-xl font-display font-black">{attempts}</div>
          </div>
          <div>
            <div className="text-[10px] font-bold uppercase text-muted-foreground mb-0.5">Finishes</div>
            <div className="text-xl font-display font-black">{finishes ?? "—"}</div>
          </div>
          <div>
            <div className="text-[10px] font-bold uppercase text-muted-foreground mb-0.5">Rate</div>
            <div className={`text-xl font-display font-black ${successRate !== null ? (successRate >= 60 ? "text-green-400" : successRate >= 35 ? "text-yellow-400" : "text-orange-400") : "text-muted-foreground"}`}>
              {successRate !== null ? `${successRate}%` : "—"}
            </div>
          </div>
        </div>
      )}

      {/* Success rate bar */}
      {successRate !== null && (
        <div className="mb-3">
          <div className="flex justify-between text-xs mb-1">
            <span className="font-bold text-muted-foreground uppercase">Success Rate</span>
            <span className={`font-bold ${successRate >= 60 ? "text-green-400" : successRate >= 35 ? "text-yellow-400" : "text-orange-400"}`}>{successRate}%</span>
          </div>
          <div className="h-3 bg-secondary/50 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${successRate}%` }}
              transition={{ duration: 0.7 }}
              className={`h-full rounded-full ${successRate >= 60 ? "bg-green-400" : successRate >= 35 ? "bg-yellow-400" : "bg-orange-400"}`}
            />
          </div>
        </div>
      )}

      {/* Expandable breakdown */}
      {technique.breakdown && (
        <div className="mt-3">
          <button
            onClick={() => setShowBreakdown(!showBreakdown)}
            className="flex items-center gap-1.5 text-xs font-bold text-primary/80 hover:text-primary transition-colors w-full text-left"
          >
            <ListChecks className="w-3.5 h-3.5" />
            Technique Breakdown
            {showBreakdown ? <ChevronUp className="w-3 h-3 ml-auto" /> : <ChevronDown className="w-3 h-3 ml-auto" />}
          </button>
          <AnimatePresence>
            {showBreakdown && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="mt-2 text-sm text-foreground/80 bg-primary/5 border border-primary/15 rounded-xl px-3 py-2.5 whitespace-pre-wrap leading-relaxed">
                  {technique.breakdown}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Notes */}
      {technique.notes && (
        <div className="mt-3 flex items-start gap-1.5">
          <StickyNote className="w-3.5 h-3.5 text-yellow-400 mt-0.5 shrink-0" />
          <p className="text-sm text-muted-foreground leading-relaxed">{technique.notes}</p>
        </div>
      )}

      {/* Video link */}
      {technique.videoUrl && (
        <a
          href={technique.videoUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-blue-400 hover:text-blue-300 transition-colors"
        >
          <ExternalLink className="w-3 h-3" />
          Watch reference video
        </a>
      )}
    </motion.div>
  );
}

function TechniqueDialog({ open, onOpenChange, existing }: { open: boolean; onOpenChange: (o: boolean) => void; existing?: Technique }) {
  const [formData, setFormData] = useState({
    name:          existing?.name          || "",
    category:      (existing?.category     || "neutral") as any,
    repsInSparring: existing?.repsInSparring ?? 0,
    successRate:   existing?.successRate   ?? 0,
    breakdown:     existing?.breakdown     || "",
    notes:         existing?.notes         || "",
    videoUrl:      existing?.videoUrl      || "",
  });

  const createMutation = useCreateTechnique();
  const updateMutation = useUpdateTechnique();
  const queryClient = useQueryClient();

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["/api/techniques"] });
    onOpenChange(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...formData,
      repsInSparring: formData.repsInSparring || undefined,
      successRate:    formData.successRate    || undefined,
      breakdown:      formData.breakdown      || undefined,
      notes:          formData.notes          || undefined,
      videoUrl:       formData.videoUrl       || undefined,
    };
    if (existing) {
      updateMutation.mutate({ id: existing.id, data: payload }, { onSuccess: invalidate });
    } else {
      createMutation.mutate({ data: payload }, { onSuccess: invalidate });
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <div className="mb-5">
        <h2 className="text-2xl font-display font-bold">{existing ? "Edit Technique" : "Add Technique"}</h2>
        <p className="text-sm text-muted-foreground mt-0.5">Build your technique arsenal.</p>
      </div>
      <form onSubmit={handleSubmit} className="space-y-5">

        {/* Name + Category */}
        <div>
          <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Technique Name</label>
          <Input required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="e.g. Blast Double, High Crotch, Granby Roll..." />
        </div>

        <div>
          <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Category</label>
          <Select
            value={formData.category}
            onChange={v => setFormData({...formData, category: v as any})}
            options={CATEGORIES.map(c => ({ label: c.label, value: c.value }))}
          />
        </div>

        {/* Live Stats */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Live Attempts</label>
            <Input type="number" min="0" value={formData.repsInSparring ?? 0} onChange={e => setFormData({...formData, repsInSparring: parseInt(e.target.value) || 0})} placeholder="0" />
          </div>
          <div>
            <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Success Rate %</label>
            <Input type="number" max="100" min="0" value={formData.successRate ?? 0} onChange={e => setFormData({...formData, successRate: parseInt(e.target.value) || 0})} placeholder="0" />
          </div>
        </div>

        {/* Breakdown */}
        <div>
          <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block flex items-center gap-1.5">
            <ListChecks className="w-3.5 h-3.5 text-primary" />
            Technique Breakdown
          </label>
          <Textarea
            value={formData.breakdown}
            onChange={e => setFormData({...formData, breakdown: e.target.value})}
            placeholder={"Step-by-step breakdown:\n1. Set up with wrist tie...\n2. Drive off the whistle...\n3. Change levels, penetrate...\n4. Drive through and finish to the hip..."}
            rows={5}
          />
        </div>

        {/* Notes */}
        <div>
          <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block flex items-center gap-1.5">
            <StickyNote className="w-3.5 h-3.5 text-yellow-400" />
            Coach Notes / Key Cues
          </label>
          <Textarea
            value={formData.notes}
            onChange={e => setFormData({...formData, notes: e.target.value})}
            placeholder="Keep head up, drive through, finish to the hip..."
            rows={2}
          />
        </div>

        {/* Video URL */}
        <div>
          <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block flex items-center gap-1.5">
            <Video className="w-3.5 h-3.5 text-blue-400" />
            Reference Video Link
          </label>
          <Input
            type="url"
            value={formData.videoUrl}
            onChange={e => setFormData({...formData, videoUrl: e.target.value})}
            placeholder="https://youtube.com/watch?v=..."
          />
        </div>

        <Button type="submit" className="w-full" disabled={isPending}>
          {isPending ? "Saving..." : existing ? "Save Changes" : "Add to Arsenal"}
        </Button>
      </form>
    </Dialog>
  );
}
