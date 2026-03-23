import { useState } from "react";
import { useGetGameTree, useCreateGameTreeEntry, useUpdateGameTreeEntry, useDeleteGameTreeEntry, GameTreeEntry } from "@workspace/api-client-react";
import { Network, Plus, Trash2, Edit2, ArrowRight, ChevronDown, ChevronUp, Sparkles, Loader2, CheckSquare, Square, Bot, Info } from "lucide-react";
import { Dialog, Input, Textarea, Select, Button } from "@/components/ui/DialogComponents";
import { useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";

const CATEGORY_META: Record<string, { label: string; color: string; border: string; badge: string; nodeBg: string; arrowColor: string; emoji: string }> = {
  offense:  { label: "Offense",  color: "text-orange-400", border: "border-l-orange-500", badge: "bg-orange-500/15 text-orange-400 border-orange-500/30", nodeBg: "bg-orange-500/10 border-orange-500/30",  arrowColor: "text-orange-400", emoji: "⚔️" },
  defense:  { label: "Defense",  color: "text-blue-400",   border: "border-l-blue-500",   badge: "bg-blue-500/15 text-blue-400 border-blue-500/30",     nodeBg: "bg-blue-500/10 border-blue-500/30",      arrowColor: "text-blue-400",   emoji: "🛡️" },
  scramble: { label: "Scramble", color: "text-purple-400", border: "border-l-purple-500", badge: "bg-purple-500/15 text-purple-400 border-purple-500/30", nodeBg: "bg-purple-500/10 border-purple-500/30",  arrowColor: "text-purple-400", emoji: "🌀" },
  setups:   { label: "Setups",   color: "text-green-400",  border: "border-l-green-500",  badge: "bg-green-500/15 text-green-400 border-green-500/30",   nodeBg: "bg-green-500/10 border-green-500/30",    arrowColor: "text-green-400",  emoji: "🎯" },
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

const NODE_LABELS = ["Attack", "Opp Reacts", "Counter", "Finish"];
const NODE_COLORS = [
  "bg-orange-500/20 border-orange-400/50 text-orange-300",
  "bg-red-500/20 border-red-400/50 text-red-300",
  "bg-blue-500/20 border-blue-400/50 text-blue-300",
  "bg-green-500/20 border-green-400/50 text-green-300",
];

type GeneratedChain = {
  primaryTechnique: string;
  opponentReaction: string;
  counter: string;
  followUp?: string | null;
  notes?: string | null;
  category: string;
  selected?: boolean;
};

export default function WrestlingSystems() {
  const { data: entries, isLoading } = useGetGameTree();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editEntry, setEditEntry] = useState<GameTreeEntry | null>(null);
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [filterPrimary, setFilterPrimary] = useState<string>("");
  const [activeTab, setActiveTab] = useState<"systems" | "ai">("systems");

  // AI builder state
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiCategory, setAiCategory] = useState("offense");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiChains, setAiChains] = useState<GeneratedChain[]>([]);
  const [aiError, setAiError] = useState("");
  const [savingAi, setSavingAi] = useState(false);

  const createM = useCreateGameTreeEntry();
  const queryClient = useQueryClient();

  const filtered = (entries || []).filter(e => {
    if (filterCategory !== "all" && e.category !== filterCategory) return false;
    if (filterPrimary && !e.primaryTechnique.toLowerCase().includes(filterPrimary.toLowerCase())) return false;
    return true;
  });

  const grouped: Record<string, GameTreeEntry[]> = {};
  for (const entry of filtered) {
    if (!grouped[entry.primaryTechnique]) grouped[entry.primaryTechnique] = [];
    grouped[entry.primaryTechnique].push(entry);
  }

  const generateAi = async () => {
    if (!aiPrompt.trim()) return;
    setAiLoading(true);
    setAiError("");
    setAiChains([]);
    try {
      const res = await fetch("/api/systems/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: aiPrompt, category: aiCategory }),
      });
      if (!res.ok) throw new Error("Failed to generate");
      const data = await res.json();
      setAiChains((data.chains || []).map((c: GeneratedChain) => ({ ...c, selected: true })));
    } catch (e) {
      setAiError("AI generation failed. Try again.");
    } finally {
      setAiLoading(false);
    }
  };

  const toggleAiChain = (i: number) => {
    setAiChains(prev => prev.map((c, idx) => idx === i ? { ...c, selected: !c.selected } : c));
  };

  const saveSelectedChains = async () => {
    const toSave = aiChains.filter(c => c.selected);
    if (!toSave.length) return;
    setSavingAi(true);
    for (const chain of toSave) {
      await createM.mutateAsync({
        data: {
          primaryTechnique: chain.primaryTechnique,
          opponentReaction: chain.opponentReaction,
          counter: chain.counter,
          followUp: chain.followUp || null,
          notes: chain.notes || null,
          category: (chain.category as any) || "offense",
        }
      });
    }
    queryClient.invalidateQueries({ queryKey: ["/api/game-tree"] });
    setAiChains([]);
    setAiPrompt("");
    setActiveTab("systems");
    setSavingAi(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-black uppercase italic flex items-center gap-2">
            <Network className="w-8 h-8 text-purple-400" /> Game Tree
          </h1>
          <p className="text-muted-foreground text-sm">Your wrestling systems — technique chains and counters.</p>
        </div>
        {activeTab === "systems" && (
          <Button onClick={() => setIsAddOpen(true)} className="w-full sm:w-auto bg-purple-600 hover:bg-purple-700 text-white">
            <Plus className="w-5 h-5 mr-2" /> Add Chain
          </Button>
        )}
      </div>

      {/* Tab bar */}
      <div className="flex gap-2 p-1 bg-secondary/50 rounded-xl w-fit">
        <button
          onClick={() => setActiveTab("systems")}
          className={`px-5 py-2.5 rounded-lg text-sm font-bold transition-all flex items-center gap-2 ${activeTab === "systems" ? "bg-card text-foreground shadow" : "text-muted-foreground hover:text-foreground"}`}
        >
          <Network className="w-4 h-4" /> My Systems
          {entries && entries.length > 0 && <span className="bg-purple-500/20 text-purple-400 text-xs px-1.5 py-0.5 rounded-full">{entries.length}</span>}
        </button>
        <button
          onClick={() => setActiveTab("ai")}
          className={`px-5 py-2.5 rounded-lg text-sm font-bold transition-all flex items-center gap-2 ${activeTab === "ai" ? "bg-card text-foreground shadow" : "text-muted-foreground hover:text-foreground"}`}
        >
          <Bot className="w-4 h-4" /> AI Builder
          <span className="bg-yellow-500/20 text-yellow-400 text-[10px] px-1.5 py-0.5 rounded-full font-bold">NEW</span>
        </button>
      </div>

      {/* Stats row */}
      {activeTab === "systems" && entries && entries.length > 0 && (
        <div className="grid grid-cols-4 gap-3">
          {Object.entries(CATEGORY_META).map(([cat, meta]) => {
            const count = entries.filter(e => e.category === cat).length;
            return (
              <button
                key={cat}
                onClick={() => setFilterCategory(filterCategory === cat ? "all" : cat)}
                className={`rounded-2xl p-3 text-center border transition-all ${filterCategory === cat ? meta.nodeBg : "bg-secondary/30 border-border/50 hover:border-border"}`}
              >
                <div className={`text-xl font-display font-black ${filterCategory === cat ? meta.color : "text-foreground"}`}>{count}</div>
                <div className="text-[10px] font-bold uppercase text-muted-foreground">{meta.emoji} {meta.label}</div>
              </button>
            );
          })}
        </div>
      )}

      {/* MY SYSTEMS TAB */}
      {activeTab === "systems" && (
        <>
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
              placeholder="Search technique..."
              className="ml-auto px-3 py-1.5 text-xs bg-secondary/50 border border-border/50 rounded-full text-foreground placeholder:text-muted-foreground outline-none focus:border-purple-500/50 w-44"
            />
          </div>

          {isLoading ? (
            <div className="space-y-4">{[1, 2, 3].map(i => <div key={i} className="h-32 bg-card rounded-2xl animate-pulse" />)}</div>
          ) : Object.keys(grouped).length === 0 ? (
            <div className="text-center py-16 text-muted-foreground bg-card/50 rounded-3xl border border-dashed border-border/50">
              <Network className="w-12 h-12 mx-auto mb-4 opacity-20" />
              <p className="font-bold text-lg">No chains built yet.</p>
              <p className="text-sm mt-1 mb-4">Try the AI Builder to generate your first system automatically!</p>
              <button
                onClick={() => setActiveTab("ai")}
                className="px-4 py-2 bg-yellow-500/20 text-yellow-400 rounded-full text-sm font-bold hover:bg-yellow-500/30 transition-colors flex items-center gap-2 mx-auto"
              >
                <Sparkles className="w-4 h-4" /> Open AI Builder
              </button>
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
                    <div className="p-4 space-y-4">
                      {chains.map(entry => (
                        <FlowChainCard key={entry.id} entry={entry} onEdit={() => setEditEntry(entry)} />
                      ))}
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </>
      )}

      {/* AI BUILDER TAB */}
      {activeTab === "ai" && (
        <div className="space-y-5">
          {/* Prompt box */}
          <div className="bg-card border border-yellow-500/20 rounded-2xl p-5">
            <div className="flex items-center gap-2 mb-3">
              <div className="p-2 bg-yellow-500/10 rounded-xl">
                <Sparkles className="w-5 h-5 text-yellow-400" />
              </div>
              <div>
                <h2 className="font-display font-bold text-lg">AI System Builder</h2>
                <p className="text-xs text-muted-foreground">Describe your game or a technique — AI builds the chains for you.</p>
              </div>
            </div>

            <div className="flex items-start gap-2 mb-3 bg-blue-500/5 border border-blue-500/15 rounded-xl p-3">
              <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
              <p className="text-xs text-muted-foreground">
                <span className="text-blue-400 font-bold">Examples: </span>
                "Build a blast double system including counters to common sprawl defenses" · 
                "Give me front headlock chains" · 
                "Russian 2-on-1 to shot entries with counters"
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-muted-foreground uppercase mb-1.5 block">Describe your system or technique</label>
                <textarea
                  value={aiPrompt}
                  onChange={e => setAiPrompt(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) generateAi(); }}
                  placeholder="e.g. Blast double leg takedown system, including sprawl counters and finish options..."
                  rows={3}
                  className="w-full px-3 py-2.5 bg-secondary/50 border border-border/50 rounded-xl text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-yellow-500/50 resize-none"
                />
              </div>
              <div className="flex gap-3 items-end">
                <div className="flex-1">
                  <label className="text-xs font-bold text-muted-foreground uppercase mb-1.5 block">Default Category</label>
                  <select
                    value={aiCategory}
                    onChange={e => setAiCategory(e.target.value)}
                    className="w-full px-3 py-2.5 bg-secondary/50 border border-border/50 rounded-xl text-sm text-foreground outline-none focus:border-yellow-500/50"
                  >
                    {Object.entries(CATEGORY_META).map(([v, m]) => (
                      <option key={v} value={v}>{m.emoji} {m.label}</option>
                    ))}
                  </select>
                </div>
                <button
                  onClick={generateAi}
                  disabled={aiLoading || !aiPrompt.trim()}
                  className="flex items-center gap-2 px-6 py-2.5 bg-yellow-500 hover:bg-yellow-400 disabled:opacity-50 disabled:cursor-not-allowed text-black font-bold rounded-xl transition-colors text-sm"
                >
                  {aiLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  {aiLoading ? "Generating..." : "Generate"}
                </button>
              </div>
            </div>

            {aiError && (
              <div className="mt-3 bg-red-500/10 border border-red-500/20 rounded-xl p-3 text-sm text-red-400">{aiError}</div>
            )}
          </div>

          {/* Generated chains preview */}
          {aiChains.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-lg">Generated Chains</h3>
                  <p className="text-xs text-muted-foreground">Review and select which chains to add to your system.</p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setAiChains(prev => prev.map(c => ({ ...c, selected: true })))}
                    className="text-xs text-muted-foreground hover:text-foreground px-3 py-1.5 rounded-lg hover:bg-secondary/50 transition-colors"
                  >
                    All
                  </button>
                  <button
                    onClick={() => setAiChains(prev => prev.map(c => ({ ...c, selected: false })))}
                    className="text-xs text-muted-foreground hover:text-foreground px-3 py-1.5 rounded-lg hover:bg-secondary/50 transition-colors"
                  >
                    None
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                {aiChains.map((chain, i) => {
                  const meta = CATEGORY_META[chain.category] || CATEGORY_META.offense;
                  return (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.05 }}
                      onClick={() => toggleAiChain(i)}
                      className={`border rounded-2xl p-4 cursor-pointer transition-all ${chain.selected ? "bg-card border-yellow-500/30" : "bg-card/50 border-border/30 opacity-50"}`}
                    >
                      <div className="flex items-start gap-3">
                        <div className={`mt-0.5 shrink-0 ${chain.selected ? "text-yellow-400" : "text-muted-foreground"}`}>
                          {chain.selected ? <CheckSquare className="w-5 h-5" /> : <Square className="w-5 h-5" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase border mb-2 ${meta.badge}`}>
                            {meta.emoji} {meta.label}
                          </div>
                          <FlowNodeRow
                            nodes={[
                              chain.primaryTechnique,
                              chain.opponentReaction,
                              chain.counter,
                              ...(chain.followUp ? [chain.followUp] : []),
                            ]}
                          />
                          {chain.notes && (
                            <p className="text-xs text-muted-foreground mt-2 bg-secondary/30 rounded-lg px-3 py-2 italic">💡 {chain.notes}</p>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>

              <div className="flex gap-3">
                <Button
                  onClick={saveSelectedChains}
                  disabled={savingAi || aiChains.filter(c => c.selected).length === 0}
                  className="flex-1 bg-yellow-500 hover:bg-yellow-400 text-black font-bold"
                >
                  {savingAi ? (
                    <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Saving...</>
                  ) : (
                    <>Add {aiChains.filter(c => c.selected).length} Chain{aiChains.filter(c => c.selected).length !== 1 ? 's' : ''} to My Systems</>
                  )}
                </Button>
                <button
                  onClick={() => setAiChains([])}
                  className="px-4 py-2 text-sm text-muted-foreground hover:text-foreground bg-secondary/50 hover:bg-secondary rounded-xl transition-colors font-bold"
                >
                  Clear
                </button>
              </div>
            </motion.div>
          )}
        </div>
      )}

      <ChainDialog open={isAddOpen} onOpenChange={setIsAddOpen} />
      {editEntry && <ChainDialog open={!!editEntry} onOpenChange={() => setEditEntry(null)} existing={editEntry} />}
    </div>
  );
}

function FlowNodeRow({ nodes }: { nodes: string[] }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {nodes.map((node, i) => (
        <div key={i} className="flex items-center gap-1.5">
          <div className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold ${NODE_COLORS[Math.min(i, NODE_COLORS.length - 1)]}`}>
            <div className="text-[9px] opacity-60 uppercase font-bold mb-0.5">{NODE_LABELS[Math.min(i, NODE_LABELS.length - 1)]}</div>
            {node}
          </div>
          {i < nodes.length - 1 && <ArrowRight className="w-3.5 h-3.5 text-muted-foreground shrink-0" />}
        </div>
      ))}
    </div>
  );
}

function FlowChainCard({ entry, onEdit }: { entry: GameTreeEntry; onEdit: () => void }) {
  const deleteM = useDeleteGameTreeEntry();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const meta = CATEGORY_META[entry.category] || CATEGORY_META.offense;

  const nodes = [
    entry.primaryTechnique,
    entry.opponentReaction,
    entry.counter,
    ...(entry.followUp ? [entry.followUp] : []),
  ];

  const handleDelete = () => {
    if (confirm("Delete this chain?")) {
      deleteM.mutate({ id: entry.id }, {
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/game-tree"] })
      });
    }
  };

  return (
    <div className="group">
      <div className="flex items-start gap-3">
        {/* Category dot */}
        <div className={`mt-3 w-2 h-2 rounded-full shrink-0 ${meta.color.replace("text-", "bg-")}`} />

        <div className="flex-1 min-w-0">
          {/* Category badge */}
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <span className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded border ${meta.badge}`}>{meta.emoji} {meta.label}</span>
          </div>

          {/* Flowchart nodes */}
          <FlowNodeRow nodes={nodes} />

          {entry.notes && (
            <button
              onClick={() => setOpen(!open)}
              className="flex items-center gap-1 text-[10px] text-muted-foreground hover:text-foreground mt-2 transition-colors"
            >
              {open ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              Coach note
            </button>
          )}
          {open && entry.notes && (
            <p className="text-xs text-muted-foreground mt-2 bg-secondary/30 rounded-lg px-3 py-2 italic">💡 {entry.notes}</p>
          )}
        </div>

        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0 mt-1">
          <button onClick={onEdit} className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-white/5 rounded-lg">
            <Edit2 className="w-3.5 h-3.5" />
          </button>
          <button onClick={handleDelete} className="p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg">
            <Trash2 className="w-3.5 h-3.5" />
          </button>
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
    const payload = { ...form, followUp: form.followUp || null, notes: form.notes || null };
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

      {/* Live flowchart preview */}
      {(form.primaryTechnique || form.opponentReaction || form.counter) && (
        <div className="mb-4 p-3 bg-secondary/30 rounded-xl border border-border/40">
          <p className="text-[10px] font-bold text-muted-foreground uppercase mb-2">Preview</p>
          <FlowNodeRow nodes={[
            form.primaryTechnique || "Attack",
            form.opponentReaction || "Reaction",
            form.counter || "Counter",
            ...(form.followUp ? [form.followUp] : []),
          ].filter(Boolean)} />
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Category</label>
          <Select
            value={form.category}
            onChange={v => setForm({ ...form, category: v as any })}
            options={Object.entries(CATEGORY_META).map(([v, m]) => ({ label: `${m.emoji} ${m.label}`, value: v }))}
          />
        </div>

        <div className="space-y-3">
          <div>
            <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">① Your Attack / Move</label>
            <Input required value={form.primaryTechnique} onChange={e => setForm({ ...form, primaryTechnique: e.target.value })} placeholder="e.g. Blast Double" />
            <div className="flex flex-wrap gap-1.5 mt-1.5">
              {COMMON_TECHNIQUES.slice(0, 8).map(t => (
                <button key={t} type="button" onClick={() => setForm({ ...form, primaryTechnique: t })}
                  className="px-2 py-1 text-[10px] font-bold bg-secondary/60 text-muted-foreground hover:bg-secondary hover:text-foreground rounded-full transition-colors">{t}</button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 text-muted-foreground">
            <div className="flex-1 h-px bg-border/50" />
            <ArrowRight className="w-4 h-4 shrink-0" />
            <div className="flex-1 h-px bg-border/50" />
          </div>

          <div>
            <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">② Opponent's Reaction</label>
            <Input required value={form.opponentReaction} onChange={e => setForm({ ...form, opponentReaction: e.target.value })} placeholder="e.g. Sprawl, Whizzer, Cross Face" />
            <div className="flex flex-wrap gap-1.5 mt-1.5">
              {COMMON_REACTIONS.map(r => (
                <button key={r} type="button" onClick={() => setForm({ ...form, opponentReaction: r })}
                  className="px-2 py-1 text-[10px] font-bold bg-secondary/60 text-muted-foreground hover:bg-secondary hover:text-foreground rounded-full transition-colors">{r}</button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 text-muted-foreground">
            <div className="flex-1 h-px bg-border/50" />
            <ArrowRight className="w-4 h-4 shrink-0" />
            <div className="flex-1 h-px bg-border/50" />
          </div>

          <div>
            <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">③ Your Counter</label>
            <Input required value={form.counter} onChange={e => setForm({ ...form, counter: e.target.value })} placeholder="e.g. High Crotch, Back to Single, Hip Heist" />
          </div>

          <div>
            <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">④ Follow-up / Finish (optional)</label>
            <Input value={form.followUp} onChange={e => setForm({ ...form, followUp: e.target.value })} placeholder="e.g. Back Step, Finish to Mat, Lift" />
          </div>
        </div>

        <div>
          <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Coach Note (optional)</label>
          <Textarea value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="Key timing cue, common mistake to avoid, setup tip..." />
        </div>

        <Button type="submit" className="w-full bg-purple-600 hover:bg-purple-700 text-white" disabled={isPending}>
          {isPending ? "Saving..." : existing ? "Save Changes" : "Add Chain"}
        </Button>
      </form>
    </Dialog>
  );
}
