import { useState } from "react";
import { useGetGameTree, useCreateGameTreeEntry, useUpdateGameTreeEntry, useDeleteGameTreeEntry, GameTreeEntry } from "@workspace/api-client-react";
import {
  Network, Plus, Trash2, Edit2, ArrowRight, ChevronDown, ChevronUp,
  Sparkles, Loader2, Bot, Info, Zap, Shield, Shuffle, Target,
  Crosshair, Check, BookOpen, Layers, RotateCcw, Weight, ArrowUpFromLine, X,
} from "lucide-react";
import { Dialog, Input, Textarea, Button } from "@/components/ui/DialogComponents";
import { useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

/* ────────────────────────────────────────────────────────────────────────── */
/* Constants                                                                   */
/* ────────────────────────────────────────────────────────────────────────── */

const SYSTEM_ORDER = ["setups", "offense", "defense", "scramble", "top_work", "bottom_work"] as const;

type Category = typeof SYSTEM_ORDER[number];

const CATEGORY_META: Record<Category, {
  label: string; description: string; emoji: string; icon: any;
  color: string; border: string; badge: string; nodeBg: string;
}> = {
  setups: {
    label: "Setups", description: "Hand-fighting wins to create openings for your attacks",
    emoji: "🎯", icon: Target,
    color: "text-green-400", border: "border-l-green-500",
    badge: "bg-green-500/15 text-green-400 border-green-500/30",
    nodeBg: "bg-green-500/10 border-green-500/30",
  },
  offense: {
    label: "Offense", description: "Chain attacks — single → double → high crotch",
    emoji: "⚔️", icon: Zap,
    color: "text-orange-400", border: "border-l-orange-500",
    badge: "bg-orange-500/15 text-orange-400 border-orange-500/30",
    nodeBg: "bg-orange-500/10 border-orange-500/30",
  },
  defense: {
    label: "Defense", description: "7-layer approach — stance, head, hand fighting, sprawl",
    emoji: "🛡️", icon: Shield,
    color: "text-blue-400", border: "border-l-blue-500",
    badge: "bg-blue-500/15 text-blue-400 border-blue-500/30",
    nodeBg: "bg-blue-500/10 border-blue-500/30",
  },
  scramble: {
    label: "Scramble", description: "Chaotic positions — who converts when it hits the mat",
    emoji: "🌀", icon: Shuffle,
    color: "text-purple-400", border: "border-l-purple-500",
    badge: "bg-purple-500/15 text-purple-400 border-purple-500/30",
    nodeBg: "bg-purple-500/10 border-purple-500/30",
  },
  top_work: {
    label: "Top Work", description: "Riding & par terre control — cross-wrist, cradle, gut wrench",
    emoji: "📌", icon: Weight,
    color: "text-yellow-400", border: "border-l-yellow-500",
    badge: "bg-yellow-500/15 text-yellow-400 border-yellow-500/30",
    nodeBg: "bg-yellow-500/10 border-yellow-500/30",
  },
  bottom_work: {
    label: "Bottom Work", description: "Escapes from bottom — knee slide, stand-up, switches",
    emoji: "🔄", icon: ArrowUpFromLine,
    color: "text-teal-400", border: "border-l-teal-500",
    badge: "bg-teal-500/15 text-teal-400 border-teal-500/30",
    nodeBg: "bg-teal-500/10 border-teal-500/30",
  },
};

const TECH_BY_CATEGORY: Record<Category, string[]> = {
  setups:     ["Collar Tie Snap", "Two-on-One (Russian)", "Underhook Push-Pull", "Head Post", "Fake High to Low", "Wrist Control", "Elbow Check", "Level Change Feint", "Step-in Fake", "Arm Drag"],
  offense:    ["Blast Double", "High Crotch to Double", "Single Leg", "Outside Single", "Ankle Pick", "Duck Under", "Snap Down to Single", "Fireman's Carry", "Arm Throw", "Bear Hug", "Foot Sweep"],
  defense:    ["Sprawl", "Whizzer", "Cross Face & Whizzer", "Go Behind", "Limp Arm", "Step Over Head", "Heel Pick Counter", "Stand Up", "Switch", "Granby Roll"],
  scramble:   ["Leg Lace", "Hip Heist", "Peterson Roll", "Roll-through", "Gut Wrench", "Step Over", "Ankle Lace", "Baby Legs", "Headlock Roll"],
  top_work:   ["Cross-Wrist Ride", "Gut Wrench", "Near-Side Cradle", "Far-Side Cradle", "Tight Waist & Arm Bar", "Ankle Lace", "Spiral Ride", "Two-on-One (Legs)", "Turk"],
  bottom_work:["Knee Slide Stand-Up", "Sitout & Turn In", "Switch", "Granby Roll", "Peterson Roll", "Stand-Up in Base", "Shrug & Re-grab", "Peek Out"],
};

const REACTIONS_BY_CATEGORY: Record<Category, string[]> = {
  setups:     ["Steps back", "Posts head", "Grabs collar", "Shoots first", "Underhooks", "Drops level", "Pushes back"],
  offense:    ["Sprawl", "Whizzer", "Cross Face", "Post on Head", "Step Back", "Hip Shift", "Sits Back", "Rolls Through", "Limp Arm"],
  defense:    ["Grabs leg", "Goes low", "Rolls", "Tries go-behind", "Stands up", "Re-shoots"],
  scramble:   ["Kicks legs free", "Rolls away", "Goes to back", "Tries to stand", "Bucks up"],
  top_work:   ["Bucks up", "Rolls over", "Sits to base", "Grabs leg", "Tries to stand", "Reaches back"],
  bottom_work:["Reaches around waist", "Cuts off stand-up", "Goes belly down", "Throws in legs"],
};

const COUNTERS_BY_REACTION: Record<string, string[]> = {
  Sprawl:       ["High Crotch to Double", "Go Behind", "Return to Double", "Hip Heist Out", "Back Arch"],
  Whizzer:      ["Inside Trip", "Hip Toss", "Turn Corner to Double", "Peterson Roll", "Far Knee Pick"],
  "Cross Face": ["High Crotch Inside", "Re-snap", "Pull to Single", "Step Over"],
  "Step Back":  ["Follow with Blast Double", "Fake to Ankle Pick", "Pull Head Down"],
  "Rolls away": ["Follow with leg", "Claw for ankle", "Go to gut wrench"],
  "Bucks up":   ["Tight waist pull-back", "Trip knee", "Step over to tilt"],
  "Tries to stand":["Cut & trip", "Step over head", "Re-lock"],
  default:      ["Re-attack", "Switch to High Crotch", "Back to Double", "Hip Heist Out", "Go Behind", "Turn Corner"],
};

const FINISHES: Record<Category, string[]> = {
  setups:     ["Opens into Blast Double", "Creates Ankle Pick", "Pulls to Single Leg"],
  offense:    ["Lift to Mat", "Knee Tap", "Run the Pipe", "Pull Down", "Forward Trip", "Expose the Back"],
  defense:    ["Go Behind", "Score Takedown on Counter", "Reset Neutral", "Go-Behind to Back"],
  scramble:   ["Return to Top", "Expose Back", "Convert to Legs", "Pin"],
  top_work:   ["Turn to Back", "Turn for Exposure Points", "Create Near Fall", "Gut Wrench Points"],
  bottom_work:["Full Escape to Neutral", "Create Reversal", "Score Reversal Points"],
};

const BODY_POSITIONS = [
  "Distance / Circling", "Collar Tie", "2-on-1 (Russian Tie)", "Underhook battle",
  "Body Lock / Clinch", "Level change / Partial shot", "Par Terre (top)", "Par Terre (bottom)",
  "Tie-up after sprawl",
];

const NODE_COLORS = [
  "bg-green-500/15 border-green-400/40 text-green-300",
  "bg-red-500/15 border-red-400/40 text-red-300",
  "bg-blue-500/15 border-blue-400/40 text-blue-300",
  "bg-orange-500/15 border-orange-400/40 text-orange-300",
];
const NODE_LABELS = ["Setup / Attack", "They Defend", "Your Counter", "Finish"];

type GeneratedChain = {
  primaryTechnique: string;
  opponentReaction: string;
  counter: string;
  followUp?: string | null;
  notes?: string | null;
  category: string;
  selected?: boolean;
};

/* ────────────────────────────────────────────────────────────────────────── */
/* Main page                                                                   */
/* ────────────────────────────────────────────────────────────────────────── */

export default function WrestlingSystems() {
  const { data: entries, isLoading } = useGetGameTree();
  const [isAddOpen, setIsAddOpen]   = useState(false);
  const [editEntry, setEditEntry]   = useState<GameTreeEntry | null>(null);
  const [filterPrimary, setFilterPrimary] = useState("");
  const [activeTab, setActiveTab]   = useState<"systems" | "ai">("systems");
  const [showGuide, setShowGuide]   = useState(false);

  const [aiPrompt, setAiPrompt]     = useState("");
  const [aiCategory, setAiCategory] = useState<Category>("offense");
  const [aiLoading, setAiLoading]   = useState(false);
  const [aiChains, setAiChains]     = useState<GeneratedChain[]>([]);
  const [aiError, setAiError]       = useState("");
  const [savingAi, setSavingAi]     = useState(false);

  const createM = useCreateGameTreeEntry();
  const queryClient = useQueryClient();

  const filtered = (entries || []).filter(e => {
    if (filterPrimary && !e.primaryTechnique.toLowerCase().includes(filterPrimary.toLowerCase())) return false;
    return true;
  });

  const systems: Record<string, GameTreeEntry[]> = {};
  for (const entry of filtered) {
    if (!systems[entry.primaryTechnique]) systems[entry.primaryTechnique] = [];
    systems[entry.primaryTechnique].push(entry);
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
      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      setAiChains((data.chains || []).map((c: GeneratedChain) => ({ ...c, selected: true })));
    } catch {
      setAiError("AI generation failed. Try again.");
    } finally {
      setAiLoading(false);
    }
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

  const totalByCategory = (cat: string) => (entries || []).filter(e => e.category === cat).length;

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-black uppercase italic flex items-center gap-2">
            <Network className="w-8 h-8 text-purple-400" /> Systems
          </h1>
          <p className="text-muted-foreground text-sm">Build interconnected webs of techniques, setups and counters.</p>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <button
            onClick={() => setShowGuide(!showGuide)}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-muted-foreground hover:text-foreground bg-secondary/50 rounded-xl border border-border/50 hover:border-border transition-all"
          >
            <BookOpen className="w-3.5 h-3.5" /> Framework
          </button>
          {activeTab === "systems" && (
            <Button onClick={() => setIsAddOpen(true)} className="flex-1 sm:flex-none bg-purple-600 hover:bg-purple-700 text-white">
              <Plus className="w-4 h-4 mr-1.5" /> Add Chain
            </Button>
          )}
        </div>
      </div>

      {/* Framework Guide (collapsible) */}
      <AnimatePresence>
        {showGuide && (
          <motion.div
            initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="bg-purple-500/5 border border-purple-500/20 rounded-2xl p-5 relative">
              <button onClick={() => setShowGuide(false)} className="absolute top-4 right-4 text-muted-foreground hover:text-foreground">
                <X className="w-4 h-4" />
              </button>
              <h3 className="font-display font-bold text-lg text-purple-400 mb-3 flex items-center gap-2">
                <Layers className="w-5 h-5" /> How to Build a Wrestling System
              </h3>
              <div className="space-y-2">
                {[
                  { n: "1", title: "Establish a Primary Technique", desc: "Pick your go-to attack — the move you build everything around." },
                  { n: "2", title: "Identify Common Defenses", desc: "Study every way opponents shut down your primary move." },
                  { n: "3", title: "Develop Secondary Counters", desc: "For each defense, create a counter. This builds your flowchart." },
                  { n: "4", title: "Add Setups", desc: "Map your hand-fighting and tie-up sequences that create the opening." },
                  { n: "5", title: "Add Top & Bottom Work", desc: "Complete the system with par terre control and escape chains." },
                ].map(s => (
                  <div key={s.n} className="flex gap-3 items-start">
                    <span className="w-6 h-6 rounded-full bg-purple-500/20 text-purple-400 text-xs font-black flex items-center justify-center shrink-0 mt-0.5">{s.n}</span>
                    <div>
                      <span className="font-bold text-sm text-foreground">{s.title}: </span>
                      <span className="text-sm text-muted-foreground">{s.desc}</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-4 pt-4 border-t border-purple-500/15 grid grid-cols-2 sm:grid-cols-3 gap-2">
                {SYSTEM_ORDER.map(cat => {
                  const m = CATEGORY_META[cat];
                  const Icon = m.icon;
                  return (
                    <div key={cat} className="flex items-start gap-2">
                      <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${m.color}`} />
                      <div>
                        <div className={`text-[11px] font-bold ${m.color}`}>{m.emoji} {m.label}</div>
                        <div className="text-[10px] text-muted-foreground leading-snug">{m.description}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tabs */}
      <div className="flex gap-2 p-1 bg-secondary/50 rounded-xl w-fit">
        <button onClick={() => setActiveTab("systems")} className={cn(
          "px-5 py-2.5 rounded-lg text-sm font-bold transition-all flex items-center gap-2",
          activeTab === "systems" ? "bg-card text-foreground shadow" : "text-muted-foreground hover:text-foreground"
        )}>
          <Network className="w-4 h-4" /> My Systems
          {entries && entries.length > 0 && (
            <span className="bg-purple-500/20 text-purple-400 text-xs px-1.5 py-0.5 rounded-full">{Object.keys(systems).length}</span>
          )}
        </button>
        <button onClick={() => setActiveTab("ai")} className={cn(
          "px-5 py-2.5 rounded-lg text-sm font-bold transition-all flex items-center gap-2",
          activeTab === "ai" ? "bg-card text-foreground shadow" : "text-muted-foreground hover:text-foreground"
        )}>
          <Bot className="w-4 h-4" /> AI Builder
          <span className="bg-yellow-500/20 text-yellow-400 text-[10px] px-1.5 py-0.5 rounded-full font-bold">AI</span>
        </button>
      </div>

      {/* ── MY SYSTEMS TAB ── */}
      {activeTab === "systems" && (
        <>
          {/* Component summary bar */}
          {entries && entries.length > 0 && (
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {SYSTEM_ORDER.map(cat => {
                const m = CATEGORY_META[cat];
                const Icon = m.icon;
                const count = totalByCategory(cat);
                return (
                  <div key={cat} className={cn("rounded-xl p-2.5 border text-center", count > 0 ? m.nodeBg : "bg-secondary/20 border-border/40")}>
                    <Icon className={`w-3.5 h-3.5 mx-auto mb-0.5 ${count > 0 ? m.color : "text-muted-foreground/40"}`} />
                    <div className={`text-lg font-display font-black ${count > 0 ? m.color : "text-muted-foreground/40"}`}>{count}</div>
                    <div className="text-[9px] font-bold uppercase text-muted-foreground/60 leading-tight">{m.label}</div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Search */}
          {entries && entries.length > 0 && (
            <input
              value={filterPrimary}
              onChange={e => setFilterPrimary(e.target.value)}
              placeholder="Search by primary technique..."
              className="w-full px-4 py-2.5 text-sm bg-secondary/50 border border-border/50 rounded-xl text-foreground placeholder:text-muted-foreground outline-none focus:border-purple-500/50"
            />
          )}

          {isLoading ? (
            <div className="space-y-4">{[1, 2].map(i => <div key={i} className="h-40 bg-card rounded-2xl animate-pulse" />)}</div>
          ) : Object.keys(systems).length === 0 ? (
            <EmptyState onAdd={() => setIsAddOpen(true)} onAi={() => setActiveTab("ai")} />
          ) : (
            <div className="space-y-5">
              <AnimatePresence>
                {Object.entries(systems).map(([primary, chains]) => (
                  <SystemCard key={primary} primary={primary} chains={chains} onEdit={e => setEditEntry(e)} />
                ))}
              </AnimatePresence>
            </div>
          )}
        </>
      )}

      {/* ── AI BUILDER TAB ── */}
      {activeTab === "ai" && (
        <AiBuilderTab
          aiPrompt={aiPrompt} setAiPrompt={setAiPrompt}
          aiCategory={aiCategory} setAiCategory={setAiCategory}
          aiLoading={aiLoading} aiError={aiError} aiChains={aiChains}
          onGenerate={generateAi}
          onToggle={i => setAiChains(prev => prev.map((c, idx) => idx === i ? { ...c, selected: !c.selected } : c))}
          onSave={saveSelectedChains} savingAi={savingAi}
        />
      )}

      <ChainDialog open={isAddOpen} onOpenChange={setIsAddOpen} />
      {editEntry && <ChainDialog open={!!editEntry} onOpenChange={() => setEditEntry(null)} existing={editEntry} />}
    </div>
  );
}

/* ────────────────────────────────────────────────────────────────────────── */
/* System Card                                                                 */
/* ────────────────────────────────────────────────────────────────────────── */

function SystemCard({ primary, chains, onEdit }: { primary: string; chains: GameTreeEntry[]; onEdit: (e: GameTreeEntry) => void }) {
  const [collapsed, setCollapsed] = useState(false);

  const byCategory = (cat: Category) => chains.filter(c => (c.category as any) === cat);

  const filledSections = SYSTEM_ORDER.filter(cat => byCategory(cat).length > 0);

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
      className="bg-card border border-border/50 rounded-2xl overflow-hidden"
    >
      {/* System header */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="w-full flex items-center gap-3 p-4 border-b border-border/30 hover:bg-white/3 transition-colors"
      >
        <div className="p-2 bg-purple-500/10 rounded-xl shrink-0"><Network className="w-4 h-4 text-purple-400" /></div>
        <div className="flex-1 text-left">
          <h3 className="font-display font-bold text-lg leading-tight">{primary}</h3>
          <p className="text-xs text-muted-foreground">
            {filledSections.map(cat => `${CATEGORY_META[cat].emoji} ${CATEGORY_META[cat].label}`).join(" · ")}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs text-muted-foreground bg-secondary/50 px-2 py-1 rounded-lg">{chains.length} chain{chains.length !== 1 ? "s" : ""}</span>
          {collapsed ? <ChevronDown className="w-4 h-4 text-muted-foreground" /> : <ChevronUp className="w-4 h-4 text-muted-foreground" />}
        </div>
      </button>

      {!collapsed && (
        <div className="p-4 space-y-5">
          {SYSTEM_ORDER.map(cat => {
            const section = byCategory(cat);
            if (section.length === 0) return null;
            const m = CATEGORY_META[cat];
            const Icon = m.icon;
            return (
              <div key={cat}>
                <div className={cn("flex items-center gap-2 mb-3 pb-2 border-b", `border-b-${m.color.split("-")[1]}-500/20`)}>
                  <div className={cn("p-1.5 rounded-lg", m.nodeBg)}>
                    <Icon className={`w-3.5 h-3.5 ${m.color}`} />
                  </div>
                  <span className={`text-xs font-black uppercase tracking-wide ${m.color}`}>{m.emoji} {m.label}</span>
                  <span className="text-[10px] text-muted-foreground ml-auto">{section.length} chain{section.length !== 1 ? "s" : ""}</span>
                </div>
                <div className="space-y-3 pl-1">
                  {section.map(entry => <ChainRow key={entry.id} entry={entry} onEdit={() => onEdit(entry)} />)}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </motion.div>
  );
}

/* ────────────────────────────────────────────────────────────────────────── */
/* Chain Row                                                                   */
/* ────────────────────────────────────────────────────────────────────────── */

function ChainRow({ entry, onEdit }: { entry: GameTreeEntry; onEdit: () => void }) {
  const deleteM = useDeleteGameTreeEntry();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

  const nodes = [entry.primaryTechnique, entry.opponentReaction, entry.counter, ...(entry.followUp ? [entry.followUp] : [])];

  const handleDelete = () => {
    if (confirm("Delete this chain?")) {
      deleteM.mutate({ id: entry.id }, { onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/game-tree"] }) });
    }
  };

  return (
    <div className="group">
      <div className="flex items-start gap-2">
        <div className="flex-1 min-w-0">
          <FlowNodeRow nodes={nodes} />
          {entry.notes && (
            <>
              <button onClick={() => setOpen(!open)} className="flex items-center gap-1 text-[10px] text-muted-foreground hover:text-foreground mt-2 transition-colors">
                {open ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                {open ? "Hide note" : "Coach note"}
              </button>
              {open && <p className="text-xs text-muted-foreground mt-1.5 bg-secondary/30 rounded-lg px-3 py-2 italic">💡 {entry.notes}</p>}
            </>
          )}
        </div>
        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0 mt-0.5">
          <button onClick={onEdit} className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-white/5 rounded-lg"><Edit2 className="w-3.5 h-3.5" /></button>
          <button onClick={handleDelete} className="p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg"><Trash2 className="w-3.5 h-3.5" /></button>
        </div>
      </div>
    </div>
  );
}

/* ────────────────────────────────────────────────────────────────────────── */
/* Flow node row                                                               */
/* ────────────────────────────────────────────────────────────────────────── */

function FlowNodeRow({ nodes }: { nodes: string[] }) {
  const valid = nodes.filter(Boolean);
  return (
    <div className="flex flex-wrap items-center gap-1">
      {valid.map((node, i) => (
        <div key={i} className="flex items-center gap-1">
          <div className={cn("px-2 py-1 rounded-lg border text-[11px] font-bold", NODE_COLORS[Math.min(i, NODE_COLORS.length - 1)])}>
            <div className="text-[8px] opacity-50 uppercase mb-0.5">{NODE_LABELS[Math.min(i, NODE_LABELS.length - 1)]}</div>
            {node}
          </div>
          {i < valid.length - 1 && <ArrowRight className="w-3 h-3 text-muted-foreground/50 shrink-0" />}
        </div>
      ))}
    </div>
  );
}

/* ────────────────────────────────────────────────────────────────────────── */
/* Empty state                                                                 */
/* ────────────────────────────────────────────────────────────────────────── */

function EmptyState({ onAdd, onAi }: { onAdd: () => void; onAi: () => void }) {
  return (
    <div className="text-center py-14 text-muted-foreground bg-card/50 rounded-3xl border border-dashed border-border/50">
      <Network className="w-12 h-12 mx-auto mb-4 opacity-20" />
      <p className="font-bold text-lg text-foreground">No systems built yet.</p>
      <p className="text-sm mt-1 mb-2">Start with your go-to technique and map the chains from there.</p>
      <p className="text-xs text-muted-foreground/60 mb-6 max-w-xs mx-auto">
        e.g. Blast Double → they sprawl → high crotch to double → lift to mat
      </p>
      <div className="flex gap-3 justify-center flex-wrap">
        <button onClick={onAdd} className="px-4 py-2.5 bg-purple-500/20 text-purple-400 rounded-xl text-sm font-bold hover:bg-purple-500/30 transition-colors flex items-center gap-2">
          <Plus className="w-4 h-4" /> Build Manually
        </button>
        <button onClick={onAi} className="px-4 py-2.5 bg-yellow-500/20 text-yellow-400 rounded-xl text-sm font-bold hover:bg-yellow-500/30 transition-colors flex items-center gap-2">
          <Sparkles className="w-4 h-4" /> Generate with AI
        </button>
      </div>
    </div>
  );
}

/* ────────────────────────────────────────────────────────────────────────── */
/* AI Builder tab                                                              */
/* ────────────────────────────────────────────────────────────────────────── */

function AiBuilderTab({
  aiPrompt, setAiPrompt, aiCategory, setAiCategory,
  aiLoading, aiError, aiChains, onGenerate, onToggle, onSave, savingAi
}: any) {
  return (
    <div className="space-y-5">
      <div className="bg-card border border-yellow-500/20 rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-4">
          <div className="p-2 bg-yellow-500/10 rounded-xl"><Bot className="w-5 h-5 text-yellow-400" /></div>
          <div>
            <h2 className="font-display font-bold text-xl">AI System Builder</h2>
            <p className="text-xs text-muted-foreground">Describe your wrestling style — AI generates complete technique chains.</p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="text-xs font-bold text-muted-foreground uppercase mb-2 block">System Component</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {SYSTEM_ORDER.map(cat => {
                const m = CATEGORY_META[cat];
                const Icon = m.icon;
                return (
                  <button key={cat} type="button" onClick={() => setAiCategory(cat)}
                    className={cn("p-3 rounded-xl border text-left transition-all", aiCategory === cat ? m.nodeBg : "bg-secondary/30 border-border/50 hover:border-border")}>
                    <Icon className={`w-4 h-4 mb-1 ${aiCategory === cat ? m.color : "text-muted-foreground"}`} />
                    <div className={`text-xs font-bold ${aiCategory === cat ? m.color : "text-foreground"}`}>{m.emoji} {m.label}</div>
                    <div className="text-[10px] text-muted-foreground mt-0.5 leading-snug">{m.description}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Describe what you want</label>
            <textarea
              value={aiPrompt} onChange={e => setAiPrompt(e.target.value)} rows={3}
              placeholder="e.g. 'I like blast doubles and need chains when they sprawl', 'Build me a 2-on-1 Russian tie offense system', 'Top control chains from cross-wrist into gut wrench'"
              className="w-full px-4 py-3 bg-secondary/50 border border-border/50 rounded-xl text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-yellow-500/50 resize-none"
            />
          </div>

          {aiError && <div className="text-red-400 text-sm flex items-center gap-2"><Info className="w-4 h-4" />{aiError}</div>}

          <Button onClick={onGenerate} className="w-full bg-yellow-500 hover:bg-yellow-400 text-black" disabled={aiLoading || !aiPrompt.trim()}>
            {aiLoading
              ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Generating chains...</>
              : <><Sparkles className="w-4 h-4 mr-2" /> Generate Chains</>
            }
          </Button>
        </div>
      </div>

      {aiChains.length > 0 && (
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="font-bold text-lg">Generated Chains</h3>
              <p className="text-xs text-muted-foreground">Tap to toggle which chains to save.</p>
            </div>
            <div className="text-sm text-muted-foreground">{aiChains.filter((c: any) => c.selected).length}/{aiChains.length} selected</div>
          </div>

          {aiChains.map((chain: GeneratedChain, i: number) => {
            const meta = CATEGORY_META[(chain.category as Category)] || CATEGORY_META.offense;
            return (
              <div key={i} onClick={() => onToggle(i)}
                className={cn("bg-card border rounded-2xl p-4 cursor-pointer transition-all", chain.selected ? "border-yellow-500/40 bg-yellow-500/5" : "border-border/30 opacity-50")}>
                <div className="flex items-start gap-3">
                  <div className={cn("mt-0.5 w-5 h-5 rounded-md flex items-center justify-center border shrink-0 transition-all", chain.selected ? "bg-yellow-500 border-yellow-500" : "bg-secondary/50 border-border/50")}>
                    {chain.selected && <Check className="w-3 h-3 text-black" />}
                  </div>
                  <div className="flex-1 min-w-0 space-y-2">
                    <span className={cn("inline-block px-2 py-0.5 text-[10px] font-bold uppercase rounded border", meta.badge)}>{meta.emoji} {meta.label}</span>
                    <FlowNodeRow nodes={[chain.primaryTechnique, chain.opponentReaction, chain.counter, ...(chain.followUp ? [chain.followUp] : [])]} />
                    {chain.notes && <p className="text-xs text-muted-foreground italic">💡 {chain.notes}</p>}
                  </div>
                </div>
              </div>
            );
          })}

          <Button onClick={onSave} className="w-full bg-purple-600 hover:bg-purple-700 text-white"
            disabled={savingAi || !aiChains.some((c: any) => c.selected)}>
            {savingAi
              ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Saving...</>
              : <>Save {aiChains.filter((c: any) => c.selected).length} Chain{aiChains.filter((c: any) => c.selected).length !== 1 ? "s" : ""} to My Systems</>
            }
          </Button>
        </div>
      )}
    </div>
  );
}

/* ────────────────────────────────────────────────────────────────────────── */
/* Chain Dialog — step-by-step builder                                         */
/* ────────────────────────────────────────────────────────────────────────── */

function ChainDialog({ open, onOpenChange, existing }: { open: boolean; onOpenChange: (o: boolean) => void; existing?: GameTreeEntry }) {
  const [form, setForm] = useState({
    primaryTechnique: existing?.primaryTechnique || "",
    opponentReaction: existing?.opponentReaction || "",
    counter:          existing?.counter          || "",
    followUp:         existing?.followUp         || "",
    notes:            existing?.notes            || "",
    category:         (existing?.category        || "offense") as Category,
  });
  const [bodyPosition, setBodyPosition] = useState("");
  const [whenToUse, setWhenToUse]       = useState("");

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
      whenToUse    ? `When: ${whenToUse}`    : null,
      form.notes   || null,
    ].filter(Boolean).join(" | ");
    const payload = { ...form, followUp: form.followUp || null, notes: contextNote || null };
    if (existing) updateM.mutate({ id: existing.id, data: payload }, { onSuccess: invalidate });
    else createM.mutate({ data: payload }, { onSuccess: invalidate });
  };

  const isPending = createM.isPending || updateM.isPending;
  const catMeta = CATEGORY_META[form.category];
  const CatIcon = catMeta.icon;

  const techSuggestions     = TECH_BY_CATEGORY[form.category];
  const reactionSuggestions = REACTIONS_BY_CATEGORY[form.category];
  const counterSuggestions  = COUNTERS_BY_REACTION[form.opponentReaction] || COUNTERS_BY_REACTION.default;
  const finishSuggestions   = FINISHES[form.category];

  const canPreview = form.primaryTechnique || form.opponentReaction || form.counter;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <div className="mb-4">
        <h2 className="text-2xl font-display font-bold">{existing ? "Edit Chain" : "Build a Chain"}</h2>
        <p className="text-sm text-muted-foreground">Map: setup/attack → their defense → your counter → finish.</p>
      </div>

      {/* Live chain preview */}
      {canPreview && (
        <div className="mb-5 p-3 bg-secondary/30 rounded-xl border border-border/40">
          <p className="text-[10px] font-bold text-muted-foreground uppercase mb-2 flex items-center gap-1">
            <Crosshair className="w-3 h-3" /> Chain Preview
          </p>
          <FlowNodeRow nodes={[
            form.primaryTechnique || "Your Move",
            form.opponentReaction || "Their Reaction",
            form.counter          || "Your Counter",
            form.followUp,
          ].filter(Boolean) as string[]} />
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">

        {/* Step 1: System component */}
        <div>
          <StepLabel n="1" color="purple">System Component</StepLabel>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-2">
            {SYSTEM_ORDER.map(cat => {
              const m = CATEGORY_META[cat];
              const Icon = m.icon;
              return (
                <button key={cat} type="button" onClick={() => setForm({ ...form, category: cat, primaryTechnique: "", opponentReaction: "", counter: "" })}
                  className={cn("flex items-start gap-2 p-2.5 rounded-xl border text-left transition-all", form.category === cat ? m.nodeBg : "bg-secondary/30 border-border/50 hover:border-border")}>
                  <Icon className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${form.category === cat ? m.color : "text-muted-foreground"}`} />
                  <div>
                    <div className={`text-[11px] font-bold ${form.category === cat ? m.color : "text-foreground"}`}>{m.emoji} {m.label}</div>
                    <div className="text-[9px] text-muted-foreground leading-snug">{m.description}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 2: Body position */}
        <div>
          <StepLabel n="2" color="purple">Starting Position (optional)</StepLabel>
          <div className="flex flex-wrap gap-1.5 mt-2">
            {BODY_POSITIONS.map(pos => (
              <button key={pos} type="button" onClick={() => setBodyPosition(bodyPosition === pos ? "" : pos)}
                className={cn("px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-all",
                  bodyPosition === pos ? "bg-purple-500/20 border-purple-500/30 text-purple-400" : "bg-secondary/40 border-border/40 text-muted-foreground hover:text-foreground hover:border-border")}>
                {pos}
              </button>
            ))}
          </div>
        </div>

        {/* Step 3: Primary technique */}
        <div>
          <StepLabel n="3" color="orange">Your Attack / Setup Move</StepLabel>
          <Input required className="mt-2" value={form.primaryTechnique}
            onChange={e => setForm({ ...form, primaryTechnique: e.target.value, opponentReaction: "", counter: "" })}
            placeholder="What do you initiate with?" />
          <SuggestionPills
            items={techSuggestions}
            selected={form.primaryTechnique}
            color="orange"
            onSelect={t => setForm({ ...form, primaryTechnique: t, opponentReaction: "", counter: "" })}
          />
        </div>

        <FlowArrow />

        {/* Step 4: Opponent reaction */}
        <div>
          <StepLabel n="4" color="red">Their Defense / Reaction</StepLabel>
          <Input required className="mt-2" value={form.opponentReaction}
            onChange={e => setForm({ ...form, opponentReaction: e.target.value, counter: "" })}
            placeholder="How do they defend or react?" />
          <SuggestionPills
            items={reactionSuggestions}
            selected={form.opponentReaction}
            color="red"
            onSelect={r => setForm({ ...form, opponentReaction: r, counter: "" })}
          />
        </div>

        <FlowArrow />

        {/* Step 5: Counter */}
        <div>
          <StepLabel n="5" color="blue">Your Counter</StepLabel>
          <Input required className="mt-2" value={form.counter}
            onChange={e => setForm({ ...form, counter: e.target.value })}
            placeholder="What do you do next?" />
          <SuggestionPills
            items={counterSuggestions}
            selected={form.counter}
            color="blue"
            onSelect={c => setForm({ ...form, counter: c })}
          />
        </div>

        {/* Step 6: Finish */}
        <div>
          <StepLabel n="6" color="green">Finish / Result (optional)</StepLabel>
          <Input className="mt-2" value={form.followUp}
            onChange={e => setForm({ ...form, followUp: e.target.value })}
            placeholder="How do you finish or convert?" />
          <SuggestionPills
            items={finishSuggestions}
            selected={form.followUp}
            color="green"
            onSelect={f => setForm({ ...form, followUp: f })}
          />
        </div>

        {/* Context */}
        <div className="space-y-3">
          <div>
            <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">When to use this chain</label>
            <Input value={whenToUse} onChange={e => setWhenToUse(e.target.value)}
              placeholder="e.g. When they're square, heavy-footed, losing on points..." />
          </div>
          <div>
            <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Coaching Note (optional)</label>
            <Textarea value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })}
              placeholder="Key timing, body position cue, common mistake, what makes this work..." />
          </div>
        </div>

        <Button type="submit" className="w-full bg-purple-600 hover:bg-purple-700 text-white" disabled={isPending}>
          {isPending ? "Saving..." : existing ? "Save Changes" : "Add to My Systems"}
        </Button>
      </form>
    </Dialog>
  );
}

/* ────────────────────────────────────────────────────────────────────────── */
/* Small helper components                                                     */
/* ────────────────────────────────────────────────────────────────────────── */

const COLOR_MAP: Record<string, string> = {
  purple: "bg-purple-500/20 text-purple-400",
  orange: "bg-orange-500/20 text-orange-400",
  red:    "bg-red-500/20 text-red-400",
  blue:   "bg-blue-500/20 text-blue-400",
  green:  "bg-green-500/20 text-green-400",
};
const PILL_SELECTED: Record<string, string> = {
  orange: "bg-orange-500/20 border-orange-500/30 text-orange-400",
  red:    "bg-red-500/20 border-red-500/30 text-red-400",
  blue:   "bg-blue-500/20 border-blue-500/30 text-blue-400",
  green:  "bg-green-500/20 border-green-500/30 text-green-400",
};

function StepLabel({ n, color, children }: { n: string; color: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground uppercase">
      <span className={cn("w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black", COLOR_MAP[color])}>{n}</span>
      {children}
    </div>
  );
}

function FlowArrow() {
  return (
    <div className="flex items-center gap-2 text-muted-foreground/30">
      <div className="flex-1 h-px bg-border/20" />
      <ArrowRight className="w-4 h-4 shrink-0" />
      <div className="flex-1 h-px bg-border/20" />
    </div>
  );
}

function SuggestionPills({ items, selected, color, onSelect }: { items: string[]; selected: string; color: string; onSelect: (v: string) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5 mt-2">
      {items.map(item => (
        <button key={item} type="button" onClick={() => onSelect(item === selected ? "" : item)}
          className={cn("px-2.5 py-1 text-[10px] font-bold border rounded-lg transition-all",
            selected === item ? PILL_SELECTED[color] || PILL_SELECTED.blue : "bg-secondary/40 border-border/40 text-muted-foreground hover:text-foreground hover:border-border")}>
          {item}
        </button>
      ))}
    </div>
  );
}
