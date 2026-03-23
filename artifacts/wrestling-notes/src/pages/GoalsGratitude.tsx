import { useState } from "react";
import { useGetGoals, useCreateGoal, useUpdateGoal, useDeleteGoal, useGetGratitude, useCreateGratitudeEntry, useUpdateGratitudeEntry, useDeleteGratitudeEntry, Goal, GratitudeEntry } from "@workspace/api-client-react";
import { Heart, Target, Plus, Trash2, Edit2, CheckCircle2, Circle, Star, ChevronDown, ChevronUp } from "lucide-react";
import { Dialog, Input, Textarea, Select, Button } from "@/components/ui/DialogComponents";
import { formatDate } from "@/lib/utils";
import { useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";

const CURRENT_YEAR = new Date().getFullYear();

const GOAL_CATEGORIES: Record<string, { label: string; color: string; bg: string; emoji: string }> = {
  performance:  { label: "Performance",  color: "text-orange-400", bg: "bg-orange-500/10", emoji: "💪" },
  competition:  { label: "Competition",  color: "text-yellow-400", bg: "bg-yellow-500/10", emoji: "🏆" },
  technique:    { label: "Technique",    color: "text-blue-400",   bg: "bg-blue-500/10",   emoji: "🎯" },
  mindset:      { label: "Mindset",      color: "text-purple-400", bg: "bg-purple-500/10", emoji: "🧠" },
  physical:     { label: "Physical",     color: "text-green-400",  bg: "bg-green-500/10",  emoji: "🏃" },
  other:        { label: "Other",        color: "text-muted-foreground", bg: "bg-secondary/50", emoji: "⭐" },
};

const MOOD_LABELS: Record<number, { label: string; emoji: string }> = {
  1: { label: "Rough", emoji: "😔" },
  2: { label: "OK", emoji: "😐" },
  3: { label: "Good", emoji: "🙂" },
  4: { label: "Great", emoji: "😊" },
  5: { label: "Excellent", emoji: "🔥" },
};

export default function GoalsGratitude() {
  const { data: goals, isLoading: goalsLoading } = useGetGoals();
  const { data: gratitude, isLoading: gratLoading } = useGetGratitude();
  const [activeTab, setActiveTab] = useState<"goals" | "gratitude">("goals");
  const [isAddGoalOpen, setIsAddGoalOpen] = useState(false);
  const [editGoal, setEditGoal] = useState<Goal | null>(null);
  const [isAddGratOpen, setIsAddGratOpen] = useState(false);
  const [editGrat, setEditGrat] = useState<GratitudeEntry | null>(null);

  const thisYearGoals = goals?.filter(g => g.year === CURRENT_YEAR) || [];
  const completedCount = thisYearGoals.filter(g => g.completed).length;
  const completionPercent = thisYearGoals.length > 0 ? Math.round((completedCount / thisYearGoals.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-black uppercase italic flex items-center gap-2">
            <Heart className="w-8 h-8 text-rose-400" /> Goals & Gratitude
          </h1>
          <p className="text-muted-foreground text-sm">Track your year goals and daily reflections.</p>
        </div>
        <Button
          onClick={() => activeTab === "goals" ? setIsAddGoalOpen(true) : setIsAddGratOpen(true)}
          className="w-full sm:w-auto bg-rose-600 hover:bg-rose-700 text-white"
        >
          <Plus className="w-5 h-5 mr-2" /> {activeTab === "goals" ? "Add Goal" : "Add Entry"}
        </Button>
      </div>

      {/* Tab switcher */}
      <div className="flex gap-2">
        {[
          { value: "goals" as const, label: "🎯 Year Goals" },
          { value: "gratitude" as const, label: "🙏 Gratitude" },
        ].map(tab => (
          <button
            key={tab.value}
            onClick={() => setActiveTab(tab.value)}
            className={`px-5 py-2.5 rounded-full text-sm font-bold transition-all ${activeTab === tab.value ? "bg-rose-600 text-white" : "bg-secondary text-muted-foreground hover:text-foreground"}`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "goals" && (
        <div className="space-y-5">
          {thisYearGoals.length > 0 && (
            <div className="bg-card border border-border/50 rounded-2xl p-5">
              <div className="flex justify-between items-center mb-3">
                <span className="font-bold flex items-center gap-2"><Target className="w-4 h-4 text-rose-400" /> {CURRENT_YEAR} Progress</span>
                <span className="text-sm font-black text-rose-400">{completedCount}/{thisYearGoals.length}</span>
              </div>
              <div className="h-3 bg-secondary/50 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${completionPercent}%` }}
                  transition={{ duration: 0.8 }}
                  className="h-full bg-rose-500 rounded-full"
                />
              </div>
              <p className="text-xs text-muted-foreground mt-2">{completionPercent}% complete · {thisYearGoals.length - completedCount} remaining</p>
            </div>
          )}

          {/* Category groups */}
          {Object.entries(GOAL_CATEGORIES).map(([cat, meta]) => {
            const catGoals = thisYearGoals.filter(g => g.category === cat);
            if (catGoals.length === 0) return null;
            return (
              <div key={cat} className="space-y-2">
                <h3 className={`text-xs font-bold uppercase tracking-wider ${meta.color} flex items-center gap-1.5`}>
                  {meta.emoji} {meta.label}
                </h3>
                <AnimatePresence>
                  {catGoals.map(goal => (
                    <GoalCard key={goal.id} goal={goal} onEdit={() => setEditGoal(goal)} />
                  ))}
                </AnimatePresence>
              </div>
            );
          })}

          {goalsLoading ? (
            <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-16 bg-card rounded-2xl animate-pulse" />)}</div>
          ) : thisYearGoals.length === 0 && (
            <div className="text-center py-12 text-muted-foreground bg-card/50 rounded-3xl border border-dashed border-border/50">
              <Target className="w-12 h-12 mx-auto mb-4 opacity-20" />
              <p className="font-bold">No goals set for {CURRENT_YEAR} yet.</p>
              <p className="text-sm mt-1">Set your year targets — competition wins, technique goals, physical milestones.</p>
            </div>
          )}
        </div>
      )}

      {activeTab === "gratitude" && (
        <div className="space-y-4">
          {gratLoading ? (
            <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-24 bg-card rounded-2xl animate-pulse" />)}</div>
          ) : (
            <AnimatePresence>
              {(gratitude || []).map(entry => (
                <GratitudeCard key={entry.id} entry={entry} onEdit={() => setEditGrat(entry)} />
              ))}
              {(!gratitude || gratitude.length === 0) && (
                <div className="text-center py-12 text-muted-foreground bg-card/50 rounded-3xl border border-dashed border-border/50">
                  <Heart className="w-12 h-12 mx-auto mb-4 opacity-20" />
                  <p className="font-bold">No gratitude entries yet.</p>
                  <p className="text-sm mt-1">Reflect on what went well — victories, growth moments, breakthroughs.</p>
                </div>
              )}
            </AnimatePresence>
          )}
        </div>
      )}

      <GoalDialog open={isAddGoalOpen} onOpenChange={setIsAddGoalOpen} />
      {editGoal && <GoalDialog open={!!editGoal} onOpenChange={() => setEditGoal(null)} existing={editGoal} />}
      <GratitudeDialog open={isAddGratOpen} onOpenChange={setIsAddGratOpen} />
      {editGrat && <GratitudeDialog open={!!editGrat} onOpenChange={() => setEditGrat(null)} existing={editGrat} />}
    </div>
  );
}

function GoalCard({ goal, onEdit }: { goal: Goal; onEdit: () => void }) {
  const deleteM = useDeleteGoal();
  const updateM = useUpdateGoal();
  const queryClient = useQueryClient();
  const meta = GOAL_CATEGORIES[goal.category] || GOAL_CATEGORIES.other;

  const handleDelete = () => {
    if (confirm("Delete this goal?")) {
      deleteM.mutate({ id: goal.id }, {
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/goals"] })
      });
    }
  };

  const handleToggle = () => {
    updateM.mutate({ id: goal.id, data: {
      year: goal.year, title: goal.title, category: goal.category as any,
      completed: !goal.completed, description: goal.description || null, targetDate: goal.targetDate || null,
    }}, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/goals"] })
    });
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 5 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className={`bg-card border border-border/50 rounded-2xl p-4 flex items-start gap-3 group transition-all hover:border-white/10 ${goal.completed ? "opacity-60" : ""}`}
    >
      <button onClick={handleToggle} className={`shrink-0 mt-0.5 transition-colors ${goal.completed ? "text-emerald-400" : "text-muted-foreground hover:text-emerald-400"}`}>
        {goal.completed ? <CheckCircle2 className="w-5 h-5" /> : <Circle className="w-5 h-5" />}
      </button>
      <div className="flex-1 min-w-0">
        <div className={`font-bold text-sm ${goal.completed ? "line-through text-muted-foreground" : "text-foreground"}`}>{goal.title}</div>
        {goal.description && <p className="text-xs text-muted-foreground mt-0.5">{goal.description}</p>}
        <div className="flex items-center gap-2 mt-1.5">
          <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${meta.bg} ${meta.color}`}>{meta.emoji} {meta.label}</span>
          {goal.targetDate && <span className="text-[10px] text-muted-foreground">by {formatDate(goal.targetDate)}</span>}
        </div>
      </div>
      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
        <button onClick={onEdit} className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-white/5 rounded-lg">
          <Edit2 className="w-3.5 h-3.5" />
        </button>
        <button onClick={handleDelete} className="p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg">
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </motion.div>
  );
}

function GratitudeCard({ entry, onEdit }: { entry: GratitudeEntry; onEdit: () => void }) {
  const deleteM = useDeleteGratitudeEntry();
  const queryClient = useQueryClient();
  const moodInfo = entry.mood ? MOOD_LABELS[entry.mood] : null;

  const handleDelete = () => {
    if (confirm("Delete this entry?")) {
      deleteM.mutate({ id: entry.id }, {
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/gratitude"] })
      });
    }
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 5 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="bg-card border border-border/50 rounded-2xl p-4 group hover:border-white/10 transition-all border-l-2 border-l-rose-500"
    >
      <div className="flex justify-between items-start mb-2 gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-muted-foreground">{formatDate(entry.date)}</span>
          {moodInfo && (
            <span className="text-xs px-2 py-0.5 bg-secondary/50 rounded-full">{moodInfo.emoji} {moodInfo.label}</span>
          )}
        </div>
        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
          <button onClick={onEdit} className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-white/5 rounded-lg">
            <Edit2 className="w-3.5 h-3.5" />
          </button>
          <button onClick={handleDelete} className="p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg">
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
      <p className="text-sm text-foreground leading-relaxed">{entry.entry}</p>
    </motion.div>
  );
}

function GoalDialog({ open, onOpenChange, existing }: { open: boolean; onOpenChange: (o: boolean) => void; existing?: Goal }) {
  const [form, setForm] = useState({
    year: existing?.year || CURRENT_YEAR,
    title: existing?.title || "",
    description: existing?.description || "",
    category: (existing?.category || "performance") as any,
    completed: existing?.completed || false,
    targetDate: existing?.targetDate || "",
  });
  const createM = useCreateGoal();
  const updateM = useUpdateGoal();
  const queryClient = useQueryClient();
  const invalidate = () => { queryClient.invalidateQueries({ queryKey: ["/api/goals"] }); onOpenChange(false); };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { ...form, description: form.description || null, targetDate: form.targetDate || null };
    if (existing) {
      updateM.mutate({ id: existing.id, data: payload }, { onSuccess: invalidate });
    } else {
      createM.mutate({ data: payload }, { onSuccess: invalidate });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <div className="mb-4">
        <h2 className="text-2xl font-display font-bold">{existing ? "Edit Goal" : "Add Goal"}</h2>
      </div>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Category</label>
          <Select value={form.category} onChange={v => setForm({ ...form, category: v as any })}
            options={Object.entries(GOAL_CATEGORIES).map(([v, m]) => ({ label: `${m.emoji} ${m.label}`, value: v }))} />
        </div>
        <div>
          <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Goal</label>
          <Input required value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="e.g. Win a national ranking tournament, Master the blast double" />
        </div>
        <div>
          <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Details (optional)</label>
          <Textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="More detail about what success looks like..." />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Year</label>
            <Input type="number" value={form.year} onChange={e => setForm({ ...form, year: parseInt(e.target.value) })} />
          </div>
          <div>
            <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Target Date</label>
            <Input type="date" value={form.targetDate} onChange={e => setForm({ ...form, targetDate: e.target.value })} />
          </div>
        </div>
        <label className="flex items-center gap-3 cursor-pointer">
          <input type="checkbox" checked={form.completed} onChange={e => setForm({ ...form, completed: e.target.checked })}
            className="w-4 h-4 accent-rose-500" />
          <span className="text-sm font-bold">Mark as completed</span>
        </label>
        <Button type="submit" className="w-full bg-rose-600 hover:bg-rose-700 text-white" disabled={createM.isPending || updateM.isPending}>
          {createM.isPending || updateM.isPending ? "Saving..." : existing ? "Save Changes" : "Add Goal"}
        </Button>
      </form>
    </Dialog>
  );
}

function GratitudeDialog({ open, onOpenChange, existing }: { open: boolean; onOpenChange: (o: boolean) => void; existing?: GratitudeEntry }) {
  const [form, setForm] = useState({
    date: existing?.date || new Date().toISOString().split('T')[0],
    entry: existing?.entry || "",
    mood: existing?.mood || 3,
  });
  const createM = useCreateGratitudeEntry();
  const updateM = useUpdateGratitudeEntry();
  const queryClient = useQueryClient();
  const invalidate = () => { queryClient.invalidateQueries({ queryKey: ["/api/gratitude"] }); onOpenChange(false); };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { ...form, mood: form.mood || null };
    if (existing) {
      updateM.mutate({ id: existing.id, data: payload }, { onSuccess: invalidate });
    } else {
      createM.mutate({ data: payload }, { onSuccess: invalidate });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <div className="mb-4">
        <h2 className="text-2xl font-display font-bold">{existing ? "Edit Entry" : "Gratitude Entry"}</h2>
        <p className="text-sm text-muted-foreground">What are you grateful for today?</p>
      </div>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Date</label>
          <Input type="date" required value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} />
        </div>
        <div>
          <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Entry</label>
          <Textarea required value={form.entry} onChange={e => setForm({ ...form, entry: e.target.value })} placeholder="Today I'm grateful for... Something that went well... A breakthrough I had..." rows={4} />
        </div>
        <div>
          <div className="flex justify-between mb-1">
            <label className="text-xs font-bold text-muted-foreground uppercase">Mood</label>
            <span className="text-sm">{MOOD_LABELS[form.mood]?.emoji} {MOOD_LABELS[form.mood]?.label}</span>
          </div>
          <input type="range" min="1" max="5" value={form.mood} onChange={e => setForm({ ...form, mood: parseInt(e.target.value) })} className="w-full accent-rose-500" />
          <div className="flex justify-between text-[10px] text-muted-foreground mt-0.5">
            <span>😔 Rough</span><span>🔥 Excellent</span>
          </div>
        </div>
        <Button type="submit" className="w-full bg-rose-600 hover:bg-rose-700 text-white" disabled={createM.isPending || updateM.isPending}>
          {createM.isPending || updateM.isPending ? "Saving..." : existing ? "Save Changes" : "Save Entry"}
        </Button>
      </form>
    </Dialog>
  );
}
