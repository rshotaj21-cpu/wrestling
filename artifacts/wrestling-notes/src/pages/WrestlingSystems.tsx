import { useState } from "react";
import { useGetGameTree, useCreateGameTreeEntry, useUpdateGameTreeEntry, useDeleteGameTreeEntry, GameTreeEntry } from "@workspace/api-client-react";
import { Network, Plus, Trash2, Edit2, ArrowRight, ChevronDown, ChevronUp, Sparkles, Loader2, CheckSquare, Square, Bot, Info, Zap, Shield, Shuffle, Target, Crosshair, Check } from "lucide-react";
import { Dialog, Input, Textarea, Select, Button } from "@/components/ui/DialogComponents";
import { useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";

const CATEGORY_META: Record<string, { label: string; color: string; border: string; badge: string; nodeBg: string; arrowColor: string; emoji: string; description: string; icon: any }> = {
  offense:  { label: "Offense",  color: "text-orange-400", border: "border-l-orange-500", badge: "bg-orange-500/15 text-orange-400 border-orange-500/30", nodeBg: "bg-orange-500/10 border-orange-500/30",  arrowColor: "text-orange-400", emoji: "⚔️", description: "Your attacking chains — setups into scoring moves", icon: Zap },
  defense:  { label: "Defense",  color: "text-blue-400",   border: "border-l-blue-500",   badge: "bg-blue-500/15 text-blue-400 border-blue-500/30",     nodeBg: "bg-blue-500/10 border-blue-500/30",      arrowColor: "text-blue-400",   emoji: "🛡️", description: "Counter their attacks — sprawls, whizzers, re-attacks", icon: Shield },
  scramble: { label: "Scramble", color: "text-purple-400", border: "border-l-purple-500", badge: "bg-purple-500/15 text-purple-400 border-purple-500/30", nodeBg: "bg-purple-500/10 border-purple-500/30",  arrowColor: "text-purple-400", emoji: "🌀", description: "Chaotic positions — who converts when it hits the mat", icon: Shuffle },
  setups:   { label: "Setups",   color: "text-green-400",  border: "border-l-green-500",  badge: "bg-green-500/15 text-green-400 border-green-500/30",   nodeBg: "bg-green-500/10 border-green-500/30",    arrowColor: "text-green-400",  emoji: "🎯", description: "Feints, ties and manipulations that set up your big attacks", icon: Target },
};

const TECH_BY_CATEGORY: Record<string, string[]> = {
  offense: ["Blast Double", "High Crotch to Double", "Single Leg", "Outside Single", "Ankle Pick", "Duck Under", "Snap Down to Single", "Fireman's Carry", "Arm Throw (Judo)", "Bear Hug", "Foot Sweep", "Lat Drop", "Hip Toss"],
  defense: ["Sprawl", "Whizzer", "Cross Face & Whizzer", "Go Behind", "Limp Arm", "Step Over Head", "Heel Pick Counter", "Stand Up", "Switch", "Granby Roll"],
  scramble: ["Leg Lace", "Hip Heist", "Peterson Roll", "Roll-through", "Gut Wrench", "Step Over", "Ankle Lace", "Baby Legs", "Headlock Roll"],
  setups: ["Collar Tie Snap", "Two-on-One (Russian)", "Underhook Push-Pull", "Head Post to Level Change", "Fake High to Low", "Wrist Control", "Elbow Check", "Level Change Feint", "Step-in Fake"],
};

const BODY_POSITIONS = [
  "Standing (distance)", "Collar Tie", "2-on-1 (Russian Tie)", "Underhook battle", "Body Lock / Clinch", "Level change / Partial shot", "Par Terre (top)", "Par Terre (bottom)", "Tie-up after sprawl",
];

const REACTIONS_BY_ATTACK: Record<string, string[]> = {
  default: ["Sprawl", "Whizzer", "Cross Face", "Post on Head", "Step Back", "Hip Shift", "Underhook", "Sits Back", "Goes to Mat", "Rolls Through", "Limp Arm", "Back Step Counter"],
};

const COUNTERS_BY_REACTION: Record<string, string[]> = {
  Sprawl:       ["High Crotch to Double", "Go Behind", "Return to Double", "Hip Heist Out", "Back Arch Throw"],
  Whizzer:      ["Inside Trip", "Hip Toss", "Turn Corner to Double", "Peterson Roll", "Far Knee Pick"],
  "Cross Face": ["High Crotch Inside", "Re-snap", "Pull to Single", "Step Over"],
  "Step Back":  ["Follow with Blast Double", "Fake to Ankle Pick", "Pull Head Down", "Level Change"],
  default:      ["Re-attack", "Switch to High Crotch", "Back to Double", "Hip Heist Out", "Go Behind", "Headlock", "Arm Spin", "Turn Corner"],
};

const FINISHES = ["Lift to Mat", "Knee Tap", "Run the Pipe", "Pull Down / Buckle", "Forward Trip", "Gut Wrench to Takedown", "Return to Back", "Expose the Back", "Turn-over to Pin"];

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
    } catch {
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

      <div className="flex gap-2 p-1 bg-secondary/50 rounded-xl w-fit">
        <button onClick={() => setActiveTab("systems")} className={`px-5 py-2.5 rounded-lg text-sm font-bold transition-all flex items-center gap-2 ${activeTab === "systems" ? "bg-card text-foreground shadow" : "text-muted-foreground hover:text-foreground"}`}>
          <Network className="w-4 h-4" /> My Systems
          {entries && entries.length > 0 && <span className="bg-purple-500/20 text-purple-400 text-xs px-1.5 py-0.5 rounded-full">{entries.length}</span>}
        </button>
        <button onClick={() => setActiveTab("ai")} className={`px-5 py-2.5 rounded-lg text-sm font-bold transition-all flex items-center gap-2 ${activeTab === "ai" ? "bg-card text-foreground shadow" : "text-muted-foreground hover:text-foreground"}`}>
          <Bot className="w-4 h-4" /> AI Builder
          <span className="bg-yellow-500/20 text-yellow-400 text-[10px] px-1.5 py-0.5 rounded-full font-bold">AI</span>
        </button>
      </div>

      {activeTab === "systems" && entries && entries.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {Object.entries(CATEGORY_META).map(([cat, meta]) => {
            const count = entries.filter(e => e.category === cat).length;
            const Icon = meta.icon;
            return (
              <button key={cat} onClick={() => setFilterCategory(filterCategory === cat ? "all" : cat)}
                className={`rounded-2xl p-3 text-center border transition-all ${filterCategory === cat ? meta.nodeBg : "bg-secondary/30 border-border/50 hover:border-border"}`}>
                <Icon className={`w-4 h-4 mx-auto mb-1 ${filterCategory === cat ? meta.color : "text-muted-foreground"}`} />
                <div className={`text-xl font-display font-black ${filterCategory === cat ? meta.color : "text-foreground"}`}>{count}</div>
                <div className="text-[10px] font-bold uppercase text-muted-foreground">{meta.label}</div>
              </button>
            );
          })}
        </div>
      )}

      {activeTab === "systems" && (
        <>
          <div className="flex flex-wrap gap-2 items-center">
            {[{ value: "all", label: "All" }, ...Object.entries(CATEGORY_META).map(([v, m]) => ({ value: v, label: `${m.emoji} ${m.label}` }))].map(opt => (
              <button key={opt.value} onClick={() => setFilterCategory(opt.value)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all ${filterCategory === opt.value ? "bg-foreground text-background" : "bg-secondary text-muted-foreground hover:text-foreground"}`}>
                {opt.label}
              </button>
            ))}
            <input value={filterPrimary} onChange={e => setFilterPrimary(e.target.value)} placeholder="Search technique..."
              className="ml-auto px-3 py-1.5 text-xs bg-secondary/50 border border-border/50 rounded-full text-foreground placeholder:text-muted-foreground outline-none focus:border-purple-500/50 w-44" />
          </div>

          {isLoading ? (
            <div className="space-y-4">{[1, 2, 3].map(i => <div key={i} className="h-32 bg-card rounded-2xl animate-pulse" />)}</div>
          ) : Object.keys(grouped).length === 0 ? (
            <div className="text-center py-16 text-muted-foreground bg-card/50 rounded-3xl border border-dashed border-border/50">
              <Network className="w-12 h-12 mx-auto mb-4 opacity-20" />
              <p className="font-bold text-lg">No chains built yet.</p>
              <p className="text-sm mt-1 mb-4">Add a chain manually or let AI generate your first system.</p>
              <div className="flex gap-3 justify-center">
                <button onClick={() => setIsAddOpen(true)} className="px-4 py-2 bg-purple-500/20 text-purple-400 rounded-full text-sm font-bold hover:bg-purple-500/30 transition-colors flex items-center gap-2">
                  <Plus className="w-4 h-4" /> Add Manually
                </button>
                <button onClick={() => setActiveTab("ai")} className="px-4 py-2 bg-yellow-500/20 text-yellow-400 rounded-full text-sm font-bold hover:bg-yellow-500/30 transition-colors flex items-center gap-2">
                  <Sparkles className="w-4 h-4" /> Use AI Builder
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <AnimatePresence>
                {Object.entries(grouped).map(([primary, chains]) => (
                  <motion.div key={primary} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                    className="bg-card border border-border/50 rounded-2xl overflow-hidden">
                    <div className="p-4 border-b border-border/30 flex items-center gap-3">
                      <div className="p-2 bg-purple-500/10 rounded-xl"><Network className="w-4 h-4 text-purple-400" /></div>
                      <div>
                        <h3 className="font-display font-bold text-lg">{primary}</h3>
                        <p className="text-xs text-muted-foreground">{chains.length} chain{chains.length !== 1 ? 's' : ''}</p>
                      </div>
                    </div>
                    <div className="p-4 space-y-4">
                      {chains.map(entry => <FlowChainCard key={entry.id} entry={entry} onEdit={() => setEditEntry(entry)} />)}
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </>
      )}

      {activeTab === "ai" && (
        <div className="space-y-5">
          <div className="bg-card border border-yellow-500/20 rounded-2xl p-5">
            <div className="flex items-center gap-2 mb-4">
              <div className="p-2 bg-yellow-500/10 rounded-xl"><Bot className="w-5 h-5 text-yellow-400" /></div>
              <div>
                <h2 className="font-display font-bold text-xl">AI System Builder</h2>
                <p className="text-xs text-muted-foreground">Describe your style or a situation — AI generates complete technique chains for you.</p>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-muted-foreground uppercase mb-2 block">Category</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {Object.entries(CATEGORY_META).map(([cat, meta]) => {
                    const Icon = meta.icon;
                    return (
                      <button key={cat} type="button" onClick={() => setAiCategory(cat)}
                        className={`p-3 rounded-xl border text-left transition-all ${aiCategory === cat ? meta.nodeBg : "bg-secondary/30 border-border/50 hover:border-border"}`}>
                        <Icon className={`w-4 h-4 mb-1 ${aiCategory === cat ? meta.color : "text-muted-foreground"}`} />
                        <div className={`text-xs font-bold ${aiCategory === cat ? meta.color : "text-foreground"}`}>{meta.emoji} {meta.label}</div>
                        <div className="text-[10px] text-muted-foreground mt-0.5 leading-snug">{meta.description}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Describe what you want</label>
                <textarea
                  value={aiPrompt}
                  onChange={e => setAiPrompt(e.target.value)}
                  rows={3}
                  placeholder="e.g. 'I like blast doubles and need chains when they sprawl', 'Build me a 2-on-1 Russian tie system', 'Mat wrestling chains when I'm on top'"
                  className="w-full px-4 py-3 bg-secondary/50 border border-border/50 rounded-xl text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-yellow-500/50 resize-none"
                />
              </div>
              {aiError && <div className="text-red-400 text-sm flex items-center gap-2"><Info className="w-4 h-4" />{aiError}</div>}
              <Button onClick={generateAi} className="w-full bg-yellow-500 hover:bg-yellow-400 text-black" disabled={aiLoading || !aiPrompt.trim()}>
                {aiLoading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Generating chains...</> : <><Sparkles className="w-4 h-4 mr-2" /> Generate Chains</>}
              </Button>
            </div>
          </div>

          {aiChains.length > 0 && (
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="font-bold text-lg">Generated Chains</h3>
                  <p className="text-xs text-muted-foreground">Toggle to select which chains to save. Edit them after saving.</p>
                </div>
                <div className="text-sm text-muted-foreground">{aiChains.filter(c => c.selected).length}/{aiChains.length} selected</div>
              </div>
              {aiChains.map((chain, i) => {
                const meta = CATEGORY_META[chain.category] || CATEGORY_META.offense;
                return (
                  <div key={i} onClick={() => toggleAiChain(i)} className={`bg-card border rounded-2xl p-4 cursor-pointer transition-all ${chain.selected ? "border-yellow-500/40 bg-yellow-500/5" : "border-border/30 opacity-50"}`}>
                    <div className="flex items-start gap-3">
                      <div className={`mt-0.5 w-5 h-5 rounded-md flex items-center justify-center border shrink-0 transition-all ${chain.selected ? "bg-yellow-500 border-yellow-500" : "bg-secondary/50 border-border/50"}`}>
                        {chain.selected && <Check className="w-3 h-3 text-black" />}
                      </div>
                      <div className="flex-1 min-w-0 space-y-2">
                        <span className={`inline-block px-2 py-0.5 text-[10px] font-bold uppercase rounded border ${meta.badge}`}>{meta.emoji} {meta.label}</span>
                        <FlowNodeRow nodes={[chain.primaryTechnique, chain.opponentReaction, chain.counter, ...(chain.followUp ? [chain.followUp] : [])]} />
                        {chain.notes && <p className="text-xs text-muted-foreground italic mt-1">💡 {chain.notes}</p>}
                      </div>
                    </div>
                  </div>
                );
              })}
              <Button onClick={saveSelectedChains} className="w-full bg-purple-600 hover:bg-purple-700 text-white" disabled={savingAi || !aiChains.some(c => c.selected)}>
                {savingAi ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Saving...</> : <>Save {aiChains.filter(c => c.selected).length} Chain{aiChains.filter(c => c.selected).length !== 1 ? 's' : ''} to My Systems</>}
              </Button>
            </div>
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
      {nodes.filter(Boolean).map((node, i) => (
        <div key={i} className="flex items-center gap-1.5">
          <div className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold ${NODE_COLORS[Math.min(i, NODE_COLORS.length - 1)]}`}>
            <div className="text-[9px] opacity-60 uppercase font-bold mb-0.5">{NODE_LABELS[Math.min(i, NODE_LABELS.length - 1)]}</div>
            {node}
          </div>
          {i < nodes.filter(Boolean).length - 1 && <ArrowRight className="w-3.5 h-3.5 text-muted-foreground shrink-0" />}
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

  const nodes = [entry.primaryTechnique, entry.opponentReaction, entry.counter, ...(entry.followUp ? [entry.followUp] : [])];

  const handleDelete = () => {
    if (confirm("Delete this chain?")) {
      deleteM.mutate({ id: entry.id }, { onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/game-tree"] }) });
    }
  };

  return (
    <div className="group">
      <div className="flex items-start gap-3">
        <div className={`mt-3 w-2 h-2 rounded-full shrink-0 ${meta.color.replace("text-", "bg-")}`} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <span className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded border ${meta.badge}`}>{meta.emoji} {meta.label}</span>
          </div>
          <FlowNodeRow nodes={nodes} />
          {entry.notes && (
            <button onClick={() => setOpen(!open)} className="flex items-center gap-1 text-[10px] text-muted-foreground hover:text-foreground mt-2 transition-colors">
              {open ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />} Coach note
            </button>
          )}
          {open && entry.notes && (
            <p className="text-xs text-muted-foreground mt-2 bg-secondary/30 rounded-lg px-3 py-2 italic">💡 {entry.notes}</p>
          )}
        </div>
        <div className="flex gap-1 opacity-60 hover:opacity-100 transition-opacity shrink-0 mt-1">
          <button onClick={onEdit} className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-white/5 rounded-lg"><Edit2 className="w-3.5 h-3.5" /></button>
          <button onClick={handleDelete} className="p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg"><Trash2 className="w-3.5 h-3.5" /></button>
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
  const [bodyPosition, setBodyPosition] = useState("");
  const [whenToUse, setWhenToUse] = useState("");
  const [step, setStep] = useState(0);

  const createM = useCreateGameTreeEntry();
  const updateM = useUpdateGameTreeEntry();
  const queryClient = useQueryClient();

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["/api/game-tree"] });
    onOpenChange(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const contextNote = [
      bodyPosition ? `From: ${bodyPosition}` : null,
      whenToUse ? `When to use: ${whenToUse}` : null,
      form.notes || null,
    ].filter(Boolean).join(" | ");
    const payload = { ...form, followUp: form.followUp || null, notes: contextNote || null };
    if (existing) { updateM.mutate({ id: existing.id, data: payload }, { onSuccess: invalidate }); }
    else { createM.mutate({ data: payload }, { onSuccess: invalidate }); }
  };

  const isPending = createM.isPending || updateM.isPending;
  const catMeta = CATEGORY_META[form.category] || CATEGORY_META.offense;
  const CatIcon = catMeta.icon;
  const techSuggestions = TECH_BY_CATEGORY[form.category] || TECH_BY_CATEGORY.offense;
  const reactionSuggestions = REACTIONS_BY_ATTACK[form.primaryTechnique] || REACTIONS_BY_ATTACK.default;
  const counterSuggestions = COUNTERS_BY_REACTION[form.opponentReaction] || COUNTERS_BY_REACTION.default;

  const canPreview = form.primaryTechnique || form.opponentReaction || form.counter;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <div className="mb-4">
        <h2 className="text-2xl font-display font-bold">{existing ? "Edit Chain" : "Build a Technique Chain"}</h2>
        <p className="text-sm text-muted-foreground">Map your attack → their reaction → your counter → finish.</p>
      </div>

      {canPreview && (
        <div className="mb-4 p-3 bg-secondary/30 rounded-xl border border-border/40">
          <p className="text-[10px] font-bold text-muted-foreground uppercase mb-2 flex items-center gap-1"><Crosshair className="w-3 h-3" /> Chain Preview</p>
          <FlowNodeRow nodes={[form.primaryTechnique || "Your Attack", form.opponentReaction || "Reaction", form.counter || "Counter", form.followUp].filter(Boolean) as string[]} />
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Step 1: Category + Starting Position */}
        <div>
          <div className="text-xs font-bold text-muted-foreground uppercase mb-2 flex items-center gap-1.5"><span className="w-5 h-5 bg-purple-500/20 text-purple-400 rounded-full flex items-center justify-center text-[10px] font-black">1</span> Category</div>
          <div className="grid grid-cols-2 gap-2">
            {Object.entries(CATEGORY_META).map(([cat, meta]) => {
              const Icon = meta.icon;
              return (
                <button key={cat} type="button" onClick={() => setForm({ ...form, category: cat as any, primaryTechnique: "" })}
                  className={`flex items-start gap-2 p-3 rounded-xl border text-left transition-all ${form.category === cat ? meta.nodeBg : "bg-secondary/30 border-border/50 hover:border-border"}`}>
                  <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${form.category === cat ? meta.color : "text-muted-foreground"}`} />
                  <div>
                    <div className={`text-xs font-bold ${form.category === cat ? meta.color : "text-foreground"}`}>{meta.label}</div>
                    <div className="text-[10px] text-muted-foreground leading-snug">{meta.description}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Body position */}
        <div>
          <div className="text-xs font-bold text-muted-foreground uppercase mb-2 flex items-center gap-1.5"><span className="w-5 h-5 bg-purple-500/20 text-purple-400 rounded-full flex items-center justify-center text-[10px] font-black">2</span> Starting Position (optional)</div>
          <div className="flex flex-wrap gap-1.5">
            {BODY_POSITIONS.map(pos => (
              <button key={pos} type="button" onClick={() => setBodyPosition(bodyPosition === pos ? "" : pos)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-all ${bodyPosition === pos ? "bg-purple-500/20 border-purple-500/30 text-purple-400" : "bg-secondary/40 border-border/40 text-muted-foreground hover:text-foreground hover:border-border"}`}>
                {pos}
              </button>
            ))}
          </div>
        </div>

        {/* Step 2: Attack technique */}
        <div>
          <div className="text-xs font-bold text-muted-foreground uppercase mb-2 flex items-center gap-1.5"><span className="w-5 h-5 bg-orange-500/20 text-orange-400 rounded-full flex items-center justify-center text-[10px] font-black">3</span> Your Attack / Move</div>
          <Input required value={form.primaryTechnique} onChange={e => setForm({ ...form, primaryTechnique: e.target.value, opponentReaction: "", counter: "" })} placeholder="What do you attack with?" />
          <div className="mt-2">
            <div className="text-[10px] text-muted-foreground mb-1.5 font-bold">Common {catMeta.label} moves:</div>
            <div className="flex flex-wrap gap-1.5">
              {techSuggestions.map(t => (
                <button key={t} type="button" onClick={() => setForm({ ...form, primaryTechnique: t, opponentReaction: "", counter: "" })}
                  className={`px-2.5 py-1 text-[11px] font-bold border rounded-lg transition-all ${form.primaryTechnique === t ? "bg-orange-500/20 border-orange-500/30 text-orange-400" : "bg-secondary/40 border-border/40 text-muted-foreground hover:text-foreground"}`}>
                  {t}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 text-muted-foreground/40">
          <div className="flex-1 h-px bg-border/30" /><ArrowRight className="w-4 h-4 shrink-0" /><div className="flex-1 h-px bg-border/30" />
        </div>

        {/* Step 3: Opponent reaction */}
        <div>
          <div className="text-xs font-bold text-muted-foreground uppercase mb-2 flex items-center gap-1.5"><span className="w-5 h-5 bg-red-500/20 text-red-400 rounded-full flex items-center justify-center text-[10px] font-black">4</span> Opponent's Reaction</div>
          <Input required value={form.opponentReaction} onChange={e => setForm({ ...form, opponentReaction: e.target.value, counter: "" })} placeholder="How do they defend or react?" />
          <div className="mt-2">
            <div className="text-[10px] text-muted-foreground mb-1.5 font-bold">Common reactions:</div>
            <div className="flex flex-wrap gap-1.5">
              {reactionSuggestions.map(r => (
                <button key={r} type="button" onClick={() => setForm({ ...form, opponentReaction: r, counter: "" })}
                  className={`px-2.5 py-1 text-[11px] font-bold border rounded-lg transition-all ${form.opponentReaction === r ? "bg-red-500/20 border-red-500/30 text-red-400" : "bg-secondary/40 border-border/40 text-muted-foreground hover:text-foreground"}`}>
                  {r}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 text-muted-foreground/40">
          <div className="flex-1 h-px bg-border/30" /><ArrowRight className="w-4 h-4 shrink-0" /><div className="flex-1 h-px bg-border/30" />
        </div>

        {/* Step 4: Counter */}
        <div>
          <div className="text-xs font-bold text-muted-foreground uppercase mb-2 flex items-center gap-1.5"><span className="w-5 h-5 bg-blue-500/20 text-blue-400 rounded-full flex items-center justify-center text-[10px] font-black">5</span> Your Counter</div>
          <Input required value={form.counter} onChange={e => setForm({ ...form, counter: e.target.value })} placeholder="What do you do next?" />
          <div className="mt-2">
            <div className="text-[10px] text-muted-foreground mb-1.5 font-bold">{form.opponentReaction ? `Counters to ${form.opponentReaction}:` : "Common counters:"}</div>
            <div className="flex flex-wrap gap-1.5">
              {counterSuggestions.map(c => (
                <button key={c} type="button" onClick={() => setForm({ ...form, counter: c })}
                  className={`px-2.5 py-1 text-[11px] font-bold border rounded-lg transition-all ${form.counter === c ? "bg-blue-500/20 border-blue-500/30 text-blue-400" : "bg-secondary/40 border-border/40 text-muted-foreground hover:text-foreground"}`}>
                  {c}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Step 5: Finish */}
        <div>
          <div className="text-xs font-bold text-muted-foreground uppercase mb-2 flex items-center gap-1.5"><span className="w-5 h-5 bg-green-500/20 text-green-400 rounded-full flex items-center justify-center text-[10px] font-black">6</span> Finish / Follow-up (optional)</div>
          <Input value={form.followUp} onChange={e => setForm({ ...form, followUp: e.target.value })} placeholder="How do you finish or convert?" />
          <div className="flex flex-wrap gap-1.5 mt-2">
            {FINISHES.map(f => (
              <button key={f} type="button" onClick={() => setForm({ ...form, followUp: f })}
                className={`px-2.5 py-1 text-[11px] font-bold border rounded-lg transition-all ${form.followUp === f ? "bg-green-500/20 border-green-500/30 text-green-400" : "bg-secondary/40 border-border/40 text-muted-foreground hover:text-foreground"}`}>
                {f}
              </button>
            ))}
          </div>
        </div>

        {/* When to use + coaching notes */}
        <div className="space-y-3">
          <div>
            <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">When to use this chain</label>
            <Input value={whenToUse} onChange={e => setWhenToUse(e.target.value)} placeholder="e.g. When they're squatting low, on a heavy footed opponent, when losing on points..." />
          </div>
          <div>
            <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Coaching Note / Key Detail (optional)</label>
            <Textarea value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="Key timing, body position cue, common mistake to avoid, what makes this work..." />
          </div>
        </div>

        <Button type="submit" className="w-full bg-purple-600 hover:bg-purple-700 text-white" disabled={isPending}>
          {isPending ? "Saving..." : existing ? "Save Changes" : "Add Chain to My Systems"}
        </Button>
      </form>
    </Dialog>
  );
}
