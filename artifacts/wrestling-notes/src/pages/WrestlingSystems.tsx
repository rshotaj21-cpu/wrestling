import { useState } from "react";
import { useGetGameTree, useCreateGameTreeEntry, useUpdateGameTreeEntry, useDeleteGameTreeEntry, GameTreeEntry } from "@workspace/api-client-react";
import { Network, Plus, Trash2, Edit2, ArrowRight, ChevronDown, ChevronUp } from "lucide-react";
import { Dialog, Input, Textarea, Select, Button } from "@/components/ui/DialogComponents";
import { useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";

const CATEGORY_META: Record<string, { label: string; color: string; border: string; badge: string; emoji: string }> = {
  offense:  { label: "Offense",  color: "text-orange-400", border: "border-l-orange-500", badge: "bg-orange-500/15 text-orange-400 border-orange-500/30", emoji: "⚔️" },
  defense:  { label: "Defense",  color: "text-blue-400",   border: "border-l-blue-500",   badge: "bg-blue-500/15 text-blue-400 border-blue-500/30",   emoji: "🛡️" },
  scramble: { label: "Scramble", color: "text-purple-400", border: "border-l-purple-500", badge: "bg-purple-500/15 text-purple-400 border-purple-500/30", emoji: "🌀" },
  setups:   { label: "Setups",   color: "text-green-400",  border: "border-l-green-500",  badge: "bg-green-500/15 text-green-400 border-green-500/30",  emoji: "🎯" },
};

const COMMON_TECHNIQUES = [
  "Blast Double", "High Crotch", "Single Leg", "Outside Single", "Ankle Pick",
  "Snap Down", "Russian 2-on-1", "Underhook", "Overhook", "Duck Under",
  "Fireman's Carry", "Bear Hug", "Front Headlock", "Sprawl", "Whizzer",
];

const COMMON_REACTIONS = [
  "Sprawl", "Whizzer", "Cross Face", "Underhook", "Post on Head", "Step Back",
  "Hip Shift", "Rolls Through", "Sits Back", "Stays Standing", "Goes to Mat",
];

export default function WrestlingSystems() {
  const { data: entries, isLoading } = useGetGameTree();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editEntry, setEditEntry] = useState<GameTreeEntry | null>(null);
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [filterPrimary, setFilterPrimary] = useState<string>("");

  const filtered = (entries || []).filter(e => {
    if (filterCategory !== "all" && e.category !== filterCategory) return false;
    if (filterPrimary && !e.primaryTechnique.toLowerCase().includes(filterPrimary.toLowerCase())) return false;
    return true;
  });

  // Group by primary technique
  const grouped: Record<string, GameTreeEntry[]> = {};
  for (const entry of filtered) {
    if (!grouped[entry.primaryTechnique]) grouped[entry.primaryTechnique] = [];
    grouped[entry.primaryTechnique].push(entry);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-black uppercase italic flex items-center gap-2">
            <Network className="w-8 h-8 text-purple-400" /> Game Tree
          </h1>
          <p className="text-muted-foreground text-sm">Your wrestling systems — technique chains and counters.</p>
        </div>
        <Button onClick={() => setIsAddOpen(true)} className="w-full sm:w-auto bg-purple-600 hover:bg-purple-700 text-white">
          <Plus className="w-5 h-5 mr-2" /> Add Chain
        </Button>
      </div>

      {entries && entries.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {Object.entries(CATEGORY_META).map(([cat, meta]) => {
            const count = entries.filter(e => e.category === cat).length;
            return (
              <div key={cat} className={`rounded-2xl p-3 text-center border bg-secondary/30 border-border/50`}>
                <div className="text-lg font-display font-black">{count}</div>
                <div className="text-[10px] font-bold uppercase text-muted-foreground">{meta.emoji} {meta.label}</div>
              </div>
            );
          })}
        </div>
      )}

      <div className="flex flex-wrap gap-2 items-center">
        {[{ value: "all", label: "All" }, ...Object.entries(CATEGORY_META).map(([v, m]) => ({ value: v, label: `${m.emoji} ${m.label}` }))].map(opt => (
          <button
            key={opt.value}
            onClick={() => setFilterCategory(opt.value)}
            className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all ${filterCategory === opt.value ? "bg-foreground text-background" : "bg-secondary text-muted-foreground hover:text-foreground"}`}
          >
            {opt.label}
          </button>
        ))}
        <input
          value={filterPrimary}
          onChange={e => setFilterPrimary(e.target.value)}
          placeholder="Filter by technique..."
          className="ml-auto px-3 py-1.5 text-xs bg-secondary/50 border border-border/50 rounded-full text-foreground placeholder:text-muted-foreground outline-none focus:border-purple-500/50 w-44"
        />
      </div>

      {isLoading ? (
        <div className="space-y-4">{[1,2,3].map(i => <div key={i} className="h-32 bg-card rounded-2xl animate-pulse" />)}</div>
      ) : Object.keys(grouped).length === 0 ? (
        <div className="text-center py-16 text-muted-foreground bg-card/50 rounded-3xl border border-dashed border-border/50">
          <Network className="w-12 h-12 mx-auto mb-4 opacity-20" />
          <p className="font-bold">No chains built yet.</p>
          <p className="text-sm mt-1">Add your first technique chain — e.g. Blast Double → Sprawl → High Crotch.</p>
        </div>
      ) : (
        <div className="space-y-6">
          <AnimatePresence>
            {Object.entries(grouped).map(([primary, chains]) => (
              <motion.div
                key={primary}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="bg-card border border-border/50 rounded-2xl overflow-hidden"
              >
                <div className="p-4 border-b border-border/30 flex items-center gap-3">
                  <div className="p-2 bg-purple-500/10 rounded-xl">
                    <Network className="w-4 h-4 text-purple-400" />
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-lg">{primary}</h3>
                    <p className="text-xs text-muted-foreground">{chains.length} chain{chains.length !== 1 ? 's' : ''}</p>
                  </div>
                </div>
                <div className="p-4 space-y-3">
                  {chains.map(entry => (
                    <ChainCard key={entry.id} entry={entry} onEdit={() => setEditEntry(entry)} />
                  ))}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      <ChainDialog open={isAddOpen} onOpenChange={setIsAddOpen} />
      {editEntry && <ChainDialog open={!!editEntry} onOpenChange={() => setEditEntry(null)} existing={editEntry} />}
    </div>
  );
}

function ChainCard({ entry, onEdit }: { entry: GameTreeEntry; onEdit: () => void }) {
  const deleteM = useDeleteGameTreeEntry();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const meta = CATEGORY_META[entry.category] || CATEGORY_META.offense;

  const handleDelete = () => {
    if (confirm("Delete this chain?")) {
      deleteM.mutate({ id: entry.id }, {
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/game-tree"] })
      });
    }
  };

  return (
    <div className={`border-l-2 ${meta.border.replace('border-l-', 'border-l-').replace('border-l', '')} pl-3 group`} style={{ borderLeftColor: 'currentColor', borderLeftWidth: '2px', paddingLeft: '12px' }}>
      <div className={`border-l-2 pl-3 ${meta.border}`}>
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded border ${meta.badge}`}>{meta.emoji} {meta.label}</span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-sm font-bold">
              <span className="text-foreground">{entry.primaryTechnique}</span>
              <ArrowRight className="w-3 h-3 text-muted-foreground shrink-0" />
              <span className="text-muted-foreground">Opp: {entry.opponentReaction}</span>
              <ArrowRight className="w-3 h-3 text-muted-foreground shrink-0" />
              <span className={meta.color}>{entry.counter}</span>
              {entry.followUp && (
                <>
                  <ArrowRight className="w-3 h-3 text-muted-foreground shrink-0" />
                  <span className="text-yellow-400">{entry.followUp}</span>
                </>
              )}
            </div>
            {entry.notes && (
              <button
                onClick={() => setOpen(!open)}
                className="flex items-center gap-1 text-[10px] text-muted-foreground hover:text-foreground mt-1 transition-colors"
              >
                {open ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />} Notes
              </button>
            )}
            {open && entry.notes && (
              <p className="text-xs text-muted-foreground mt-2 bg-secondary/30 rounded-lg p-2">{entry.notes}</p>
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
      </div>
    </div>
  );
}

function ChainDialog({ open, onOpenChange, existing }: { open: boolean; onOpenChange: (o: boolean) => void; existing?: GameTreeEntry }) {
  const [form, setForm] = useState({
    primaryTechnique: existing?.primaryTechnique || "",
    opponentReaction: existing?.opponentReaction || "",
    counter: existing?.counter || "",
    followUp: existing?.followUp || "",
    notes: existing?.notes || "",
    category: (existing?.category || "offense") as any,
  });

  const createM = useCreateGameTreeEntry();
  const updateM = useUpdateGameTreeEntry();
  const queryClient = useQueryClient();

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["/api/game-tree"] });
    onOpenChange(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...form,
      followUp: form.followUp || null,
      notes: form.notes || null,
    };
    if (existing) {
      updateM.mutate({ id: existing.id, data: payload }, { onSuccess: invalidate });
    } else {
      createM.mutate({ data: payload }, { onSuccess: invalidate });
    }
  };

  const isPending = createM.isPending || updateM.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <div className="mb-4">
        <h2 className="text-2xl font-display font-bold">{existing ? "Edit Chain" : "Add Technique Chain"}</h2>
        <p className="text-sm text-muted-foreground">Build a technique → reaction → counter flow.</p>
      </div>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Category</label>
          <Select
            value={form.category}
            onChange={v => setForm({ ...form, category: v as any })}
            options={Object.entries(CATEGORY_META).map(([v, m]) => ({ label: `${m.emoji} ${m.label}`, value: v }))}
          />
        </div>

        <div>
          <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Your Technique</label>
          <Input required value={form.primaryTechnique} onChange={e => setForm({ ...form, primaryTechnique: e.target.value })} placeholder="e.g. Blast Double" />
          <div className="flex flex-wrap gap-1.5 mt-2">
            {COMMON_TECHNIQUES.slice(0, 8).map(t => (
              <button key={t} type="button" onClick={() => setForm({ ...form, primaryTechnique: t })}
                className="px-2 py-1 text-[10px] font-bold bg-secondary/60 text-muted-foreground hover:bg-secondary hover:text-foreground rounded-full transition-colors">
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex-1 h-px bg-border/50" />
          <ArrowRight className="w-4 h-4 text-muted-foreground shrink-0" />
          <div className="flex-1 h-px bg-border/50" />
        </div>

        <div>
          <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Opponent's Reaction</label>
          <Input required value={form.opponentReaction} onChange={e => setForm({ ...form, opponentReaction: e.target.value })} placeholder="e.g. Sprawl, Whizzer, Cross Face" />
          <div className="flex flex-wrap gap-1.5 mt-2">
            {COMMON_REACTIONS.map(r => (
              <button key={r} type="button" onClick={() => setForm({ ...form, opponentReaction: r })}
                className="px-2 py-1 text-[10px] font-bold bg-secondary/60 text-muted-foreground hover:bg-secondary hover:text-foreground rounded-full transition-colors">
                {r}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex-1 h-px bg-border/50" />
          <ArrowRight className="w-4 h-4 text-muted-foreground shrink-0" />
          <div className="flex-1 h-px bg-border/50" />
        </div>

        <div>
          <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Your Counter</label>
          <Input required value={form.counter} onChange={e => setForm({ ...form, counter: e.target.value })} placeholder="e.g. High Crotch, Back to Single, Hip Heist" />
        </div>

        <div>
          <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Follow-up (optional)</label>
          <Input value={form.followUp} onChange={e => setForm({ ...form, followUp: e.target.value })} placeholder="e.g. Back Step, Finish to Mat, Lift" />
        </div>

        <div>
          <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Notes (optional)</label>
          <Textarea value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="Key details, timing cues, common mistakes to avoid..." />
        </div>

        <Button type="submit" className="w-full bg-purple-600 hover:bg-purple-700 text-white" disabled={isPending}>
          {isPending ? "Saving..." : existing ? "Save Changes" : "Add Chain"}
        </Button>
      </form>
    </Dialog>
  );
}
