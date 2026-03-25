import { useState } from "react";
import {
  useGetSessions, useCreateSession, useDeleteSession, useUpdateSession,
  useGetSparringSessions, useCreateSparringSession, useUpdateSparringSession,
  Session, SparringSession
} from "@workspace/api-client-react";
import {
  Plus, Trash2, Dumbbell, Star, Calendar as CalendarIcon, Clock, Edit2,
  Swords, ChevronDown, ChevronUp, LayoutList, Kanban as KanbanIcon,
  ChevronLeft, ChevronRight,
} from "lucide-react";
import { Dialog, Input, Textarea, Select, Button } from "@/components/ui/DialogComponents";
import { formatDate } from "@/lib/utils";
import { useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";

/* ─── Types ─────────────────────────────────────────────────────────────── */

const SESSION_TYPE_META: Record<string, { label: string; color: string; border: string; badge: string; hex: string }> = {
  training:         { label: "Training",  color: "border-l-blue-500",   border: "border-l-4", badge: "bg-blue-500/10 text-blue-400 border-blue-500/20",   hex: "#3b82f6" },
  drilling:         { label: "Drilling",  color: "border-l-indigo-500", border: "border-l-4", badge: "bg-indigo-500/10 text-indigo-400 border-indigo-500/20", hex: "#6366f1" },
  competition_prep: { label: "Comp Prep", color: "border-l-orange-500", border: "border-l-4", badge: "bg-orange-500/10 text-orange-400 border-orange-500/20", hex: "#f97316" },
  technique:        { label: "Technique", color: "border-l-purple-500", border: "border-l-4", badge: "bg-purple-500/10 text-purple-400 border-purple-500/20", hex: "#a855f7" },
};

const RATING_COLORS = (r: number) => r >= 8 ? "text-green-400" : r >= 5 ? "text-yellow-400" : "text-orange-400";

/* ─── Date utils ─────────────────────────────────────────────────────────── */

const DAY_SHORT   = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function getMondayOfWeek(d: Date): Date {
  const date = new Date(d);
  const day  = date.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  date.setDate(date.getDate() + diff);
  date.setHours(0, 0, 0, 0);
  return date;
}

function addDaysToDate(d: Date, n: number): Date {
  const date = new Date(d);
  date.setDate(date.getDate() + n);
  return date;
}

function toDateStr(d: Date): string {
  return d.toISOString().split("T")[0];
}

function isToday(d: Date): boolean {
  return toDateStr(d) === toDateStr(new Date());
}

/* ─── Main page ──────────────────────────────────────────────────────────── */

export default function Sessions() {
  const { data: sessions, isLoading } = useGetSessions();
  const [isAddOpen, setIsAddOpen]     = useState(false);
  const [editSession, setEditSession] = useState<Session | null>(null);
  const [filterType, setFilterType]   = useState<string>("all");
  const [view, setView]               = useState<"list" | "board">("list");
  const [addForDate, setAddForDate]   = useState<string | null>(null);

  const filtered = sessions?.filter(s => filterType === "all" || s.sessionType === filterType) || [];
  const totalMinutes = sessions?.reduce((acc, s) => acc + s.durationMinutes, 0) || 0;
  const totalHours   = Math.round((totalMinutes / 60) * 10) / 10;

  const openAddForDate = (date: string) => {
    setAddForDate(date);
    setIsAddOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-black uppercase italic">Training Log</h1>
          <p className="text-muted-foreground text-sm">Track your progress and reflect on every session.</p>
        </div>
        <Button onClick={() => { setAddForDate(null); setIsAddOpen(true); }} className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white">
          <Plus className="w-5 h-5 mr-2" /> Log Session
        </Button>
      </div>

      {/* Stats */}
      {sessions && sessions.length > 0 && (
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-card border border-border/50 rounded-2xl p-3 text-center">
            <div className="text-2xl font-display font-black text-blue-400">{sessions.length}</div>
            <div className="text-[10px] font-bold uppercase text-muted-foreground mt-0.5">Sessions</div>
          </div>
          <div className="bg-card border border-border/50 rounded-2xl p-3 text-center">
            <div className="text-2xl font-display font-black text-primary">{totalHours}h</div>
            <div className="text-[10px] font-bold uppercase text-muted-foreground mt-0.5">Mat Time</div>
          </div>
          <div className="bg-card border border-border/50 rounded-2xl p-3 text-center">
            <div className="text-2xl font-display font-black text-yellow-400">
              {sessions.length > 0 ? Math.round(sessions.reduce((a, s) => a + s.rating, 0) / sessions.length * 10) / 10 : 0}/10
            </div>
            <div className="text-[10px] font-bold uppercase text-muted-foreground mt-0.5">Avg Rating</div>
          </div>
        </div>
      )}

      {/* View + Filter row */}
      <div className="flex items-center gap-3 flex-wrap">
        {/* View toggle */}
        <div className="flex gap-1 p-1 bg-secondary/50 rounded-xl shrink-0">
          <button
            onClick={() => setView("list")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${view === "list" ? "bg-card text-foreground shadow" : "text-muted-foreground hover:text-foreground"}`}
          >
            <LayoutList className="w-3.5 h-3.5" /> List
          </button>
          <button
            onClick={() => setView("board")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${view === "board" ? "bg-card text-foreground shadow" : "text-muted-foreground hover:text-foreground"}`}
          >
            <KanbanIcon className="w-3.5 h-3.5" /> Board
          </button>
        </div>

        {/* Type filter pills */}
        <div className="flex gap-2 overflow-x-auto pb-0.5 no-scrollbar">
          {[
            { value: "all", label: "All" },
            { value: "training", label: "Training" },
            { value: "drilling", label: "Drilling" },
            { value: "competition_prep", label: "Comp Prep" },
            { value: "technique", label: "Technique" },
          ].map(opt => (
            <button
              key={opt.value}
              onClick={() => setFilterType(opt.value)}
              className={`whitespace-nowrap px-3 py-1.5 rounded-full text-xs font-bold transition-all ${filterType === opt.value ? "bg-foreground text-background" : "bg-secondary text-muted-foreground hover:text-foreground"}`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="animate-pulse space-y-4">{[1, 2, 3].map(i => <div key={i} className="h-32 bg-card rounded-2xl" />)}</div>
      ) : view === "board" ? (
        <KanbanBoard sessions={filtered} onAddForDate={openAddForDate} />
      ) : (
        <div className="grid gap-4">
          <AnimatePresence>
            {filtered.map(session => (
              <SessionCard key={session.id} session={session} onEdit={() => setEditSession(session)} />
            ))}
            {filtered.length === 0 && (
              <div className="text-center py-12 text-muted-foreground bg-card/50 rounded-3xl border border-border/50 border-dashed">
                <Dumbbell className="w-12 h-12 mx-auto mb-4 opacity-20" />
                <p>No sessions logged yet. Get on the mat!</p>
              </div>
            )}
          </AnimatePresence>
        </div>
      )}

      <SessionDialog
        open={isAddOpen}
        onOpenChange={v => { setIsAddOpen(v); if (!v) setAddForDate(null); }}
        defaultDate={addForDate || undefined}
      />
      {editSession && (
        <SessionDialog
          open={!!editSession}
          onOpenChange={() => setEditSession(null)}
          existing={editSession}
        />
      )}
    </div>
  );
}

/* ─── Kanban Board ───────────────────────────────────────────────────────── */

function KanbanBoard({ sessions, onAddForDate }: { sessions: Session[]; onAddForDate: (date: string) => void }) {
  const [weekStart, setWeekStart] = useState(() => getMondayOfWeek(new Date()));

  const days = Array.from({ length: 7 }, (_, i) => addDaysToDate(weekStart, i));

  const prevWeek = () => setWeekStart(d => addDaysToDate(d, -7));
  const nextWeek = () => setWeekStart(d => addDaysToDate(d, 7));
  const goToday  = () => setWeekStart(getMondayOfWeek(new Date()));

  const currentWeekStart = toDateStr(getMondayOfWeek(new Date()));
  const viewWeekStart    = toDateStr(weekStart);
  const isCurrentWeek    = currentWeekStart === viewWeekStart;

  const weekLabel = `${DAY_SHORT[0]} ${days[0].getDate()} ${MONTH_NAMES[days[0].getMonth()]} – ${DAY_SHORT[6]} ${days[6].getDate()} ${MONTH_NAMES[days[6].getMonth()]}${days[0].getFullYear() !== new Date().getFullYear() ? ` ${days[0].getFullYear()}` : ""}`;

  const totalWeekSessions = sessions.filter(s => {
    const sd = new Date(s.date);
    return sd >= weekStart && sd <= days[6];
  });
  const totalWeekMin = totalWeekSessions.reduce((sum, s) => sum + s.durationMinutes, 0);

  return (
    <div className="space-y-4">
      {/* Week navigation */}
      <div className="flex items-center justify-between gap-3 bg-card border border-border/50 rounded-2xl px-4 py-3">
        <button onClick={prevWeek} className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-white/5 rounded-lg transition-colors">
          <ChevronLeft className="w-4 h-4" />
        </button>
        <div className="text-center flex-1">
          <p className="text-xs font-bold text-muted-foreground">{weekLabel}</p>
          {totalWeekSessions.length > 0 && (
            <p className="text-[10px] text-primary font-semibold mt-0.5">
              {totalWeekSessions.length} session{totalWeekSessions.length !== 1 ? "s" : ""} · {Math.round(totalWeekMin / 60 * 10) / 10}h mat time
            </p>
          )}
        </div>
        <div className="flex items-center gap-1">
          {!isCurrentWeek && (
            <button onClick={goToday} className="px-2 py-1 text-[10px] font-bold text-primary bg-primary/10 rounded-lg hover:bg-primary/20 transition-colors">
              Today
            </button>
          )}
          <button onClick={nextWeek} className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-white/5 rounded-lg transition-colors">
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Day columns — horizontal scroll on mobile */}
      <div className="flex gap-3 overflow-x-auto pb-2 -mx-4 px-4 no-scrollbar">
        {days.map((day, i) => {
          const dateStr    = toDateStr(day);
          const daySessions = sessions.filter(s => s.date === dateStr);
          const today      = isToday(day);

          return (
            <div key={dateStr} className="flex-shrink-0 w-40">
              {/* Day header */}
              <div className={`text-center rounded-2xl py-2.5 px-2 mb-2 border transition-all ${today ? "bg-primary/15 border-primary/30" : "bg-secondary/30 border-border/30"}`}>
                <div className={`text-[10px] font-black uppercase tracking-widest ${today ? "text-primary" : "text-muted-foreground"}`}>{DAY_SHORT[i]}</div>
                <div className={`text-2xl font-display font-black leading-none mt-0.5 ${today ? "text-primary" : "text-foreground"}`}>{day.getDate()}</div>
                {daySessions.length > 0 && (
                  <div className={`text-[9px] font-bold mt-1 ${today ? "text-primary/80" : "text-muted-foreground"}`}>
                    {daySessions.length} session{daySessions.length !== 1 ? "s" : ""}
                  </div>
                )}
              </div>

              {/* Session mini-cards */}
              <div className="space-y-1.5 min-h-[60px]">
                {daySessions.map(session => (
                  <KanbanSessionCard key={session.id} session={session} />
                ))}
              </div>

              {/* Add button */}
              <button
                onClick={() => onAddForDate(dateStr)}
                className="mt-2 w-full py-2 text-[11px] font-bold text-muted-foreground/40 hover:text-muted-foreground border border-dashed border-border/20 hover:border-border/50 rounded-xl transition-all"
              >
                + add
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function KanbanSessionCard({ session }: { session: Session }) {
  const meta = SESSION_TYPE_META[session.sessionType] || SESSION_TYPE_META.training;
  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-xl p-2 bg-card border border-border/40 hover:border-border/70 transition-colors cursor-default"
      style={{ borderLeftWidth: 3, borderLeftColor: meta.hex }}
    >
      <div className={`text-[9px] font-black uppercase tracking-wide mb-0.5 ${meta.badge.split(" ")[1]}`}>{meta.label}</div>
      <div className="font-bold text-[11px] leading-tight line-clamp-2">{session.title}</div>
      <div className="flex items-center gap-1.5 mt-1 text-[9px] text-muted-foreground font-semibold">
        <span>{session.durationMinutes}min</span>
        <span className="text-border">·</span>
        <span className={RATING_COLORS(session.rating)}>{session.rating}/10</span>
      </div>
    </motion.div>
  );
}

/* ─── Session Card (List view) ───────────────────────────────────────────── */

function SessionCard({ session, onEdit }: { session: Session; onEdit: () => void }) {
  const deleteMutation = useDeleteSession();
  const { data: allSparring } = useGetSparringSessions();
  const queryClient = useQueryClient();
  const [expanded, setExpanded] = useState(false);
  const meta = SESSION_TYPE_META[session.sessionType] || SESSION_TYPE_META.training;

  const linkedSparring = allSparring?.filter(s => s.sessionId === session.id) || [];
  const hasDetails = session.wentWell || session.needsWork || session.notes || linkedSparring.length > 0;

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

  const ratingColor = RATING_COLORS(session.rating);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className={`bg-card border border-border/50 rounded-2xl overflow-hidden group hover:border-white/20 transition-all ${meta.border} ${meta.color}`}
    >
      <div className="p-5">
        <div className="flex justify-between items-start mb-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <span className={`px-2 py-0.5 rounded text-xs font-bold uppercase border ${meta.badge}`}>{meta.label}</span>
              {linkedSparring.length > 0 && (
                <span className="px-2 py-0.5 rounded text-xs font-bold border bg-green-500/10 text-green-400 border-green-500/20 flex items-center gap-1">
                  <Swords className="w-3 h-3" /> {linkedSparring.length} sparring
                </span>
              )}
            </div>
            <h3 className="text-xl font-bold">{session.title}</h3>
          </div>
          <div className="flex gap-1 ml-2 opacity-60 hover:opacity-100 transition-opacity">
            <button onClick={onEdit} className="p-2 text-muted-foreground hover:text-foreground hover:bg-white/5 rounded-lg">
              <Edit2 className="w-4 h-4" />
            </button>
            <button onClick={handleDelete} className="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground mb-4">
          <span className="flex items-center gap-1.5"><CalendarIcon className="w-4 h-4" /> {formatDate(session.date)}</span>
          <span className="flex items-center gap-1.5"><Clock className="w-4 h-4" /> {session.durationMinutes} min</span>
        </div>

        <div className="mb-3">
          <div className="flex justify-between items-center mb-1">
            <span className="text-xs font-bold uppercase text-muted-foreground flex items-center gap-1"><Star className="w-3 h-3" /> Session Rating</span>
            <span className={`text-sm font-black ${ratingColor}`}>{session.rating}/10</span>
          </div>
          <div className="h-2 bg-secondary/50 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${(session.rating / 10) * 100}%` }}
              transition={{ duration: 0.6, ease: "easeOut" }}
              className={`h-full rounded-full ${session.rating >= 8 ? "bg-green-400" : session.rating >= 5 ? "bg-yellow-400" : "bg-orange-400"}`}
            />
          </div>
        </div>

        {hasDetails && (
          <button onClick={() => setExpanded(!expanded)} className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors">
            {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            {expanded ? "Hide details" : "Show details"}
          </button>
        )}
      </div>

      {expanded && (
        <div className="px-5 pb-5 space-y-3 border-t border-border/30 pt-4">
          {(session.wentWell || session.needsWork) && (
            <div className="grid sm:grid-cols-2 gap-3">
              {session.wentWell && (
                <div className="bg-emerald-500/5 border border-emerald-500/10 rounded-xl p-3">
                  <div className="text-xs font-bold text-emerald-400 uppercase mb-1">✓ Went Well</div>
                  <p className="text-sm text-muted-foreground">{session.wentWell}</p>
                </div>
              )}
              {session.needsWork && (
                <div className="bg-orange-500/5 border border-orange-500/10 rounded-xl p-3">
                  <div className="text-xs font-bold text-orange-400 uppercase mb-1">⚠ Needs Work</div>
                  <p className="text-sm text-muted-foreground">{session.needsWork}</p>
                </div>
              )}
            </div>
          )}
          {session.notes && (
            <div className="bg-secondary/30 rounded-xl p-3">
              <div className="text-xs font-bold text-muted-foreground uppercase mb-1">Notes</div>
              <p className="text-sm text-muted-foreground">{session.notes}</p>
            </div>
          )}
          {linkedSparring.length > 0 && (
            <div className="bg-green-500/5 border border-green-500/15 rounded-xl p-3">
              <div className="text-xs font-bold text-green-400 uppercase mb-2 flex items-center gap-1.5">
                <Swords className="w-3 h-3" /> Linked Sparring
              </div>
              <div className="space-y-2">
                {linkedSparring.map(s => {
                  const totalMin = Math.round(s.rounds * s.roundDurationSeconds / 60);
                  return (
                    <div key={s.id} className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-green-500/15 border border-green-500/20 flex items-center justify-center text-green-400 font-black text-xs">{s.rounds}</div>
                        <span className="font-bold">{s.rounds} rounds × {s.roundDurationSeconds / 60}min</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span>{totalMin}min</span>
                        <span className="text-green-400 font-bold">E: {s.enduranceRating}/5</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
}

/* ─── Session Dialog ─────────────────────────────────────────────────────── */

const EMPTY_SPARRING = {
  enabled: false, rounds: 5, minutesPerRound: 5, enduranceRating: 3, roundsRating: 3, wentWell: "", needsWork: "",
};

function SessionDialog({ open, onOpenChange, existing, defaultDate }: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  existing?: Session;
  defaultDate?: string;
}) {
  const { data: allSparring } = useGetSparringSessions();
  const [formData, setFormData] = useState({
    title: existing?.title || "",
    date: existing?.date || defaultDate || new Date().toISOString().split('T')[0],
    durationMinutes: existing?.durationMinutes || 90,
    rating: existing?.rating || 7,
    sessionType: (existing?.sessionType || "training") as any,
    wentWell: existing?.wentWell || "",
    needsWork: existing?.needsWork || "",
    notes: existing?.notes || "",
  });

  const currentlyLinked = allSparring?.filter(s => s.sessionId === existing?.id) || [];
  const [selectedSparringIds, setSelectedSparringIds] = useState<Set<number>>(new Set(currentlyLinked.map(s => s.id)));
  const [showSparringPicker, setShowSparringPicker]   = useState(currentlyLinked.length > 0);
  const [inlineSparring, setInlineSparring]           = useState(EMPTY_SPARRING);
  const [showCreateSparring, setShowCreateSparring]   = useState(false);

  const createMutation       = useCreateSession();
  const updateMutation       = useUpdateSession();
  const createSparringMutation = useCreateSparringSession();
  const updateSparringMutation = useUpdateSparringSession();
  const queryClient          = useQueryClient();

  const sameDateSparring = allSparring?.filter(s => s.date === formData.date && (!s.sessionId || s.sessionId === existing?.id)) || [];

  const toggleSparring = (id: number) => {
    setSelectedSparringIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const linkSparring = async (sessionId: number) => {
    const prevLinkedIds  = new Set(currentlyLinked.map(s => s.id));
    const allSparringData = allSparring || [];
    const toLink   = allSparringData.filter(s => selectedSparringIds.has(s.id));
    const toUnlink = allSparringData.filter(s => prevLinkedIds.has(s.id) && !selectedSparringIds.has(s.id));
    await Promise.all([
      ...toLink.map(s => updateSparringMutation.mutateAsync({ id: s.id, data: { date: s.date, rounds: s.rounds, roundDurationSeconds: s.roundDurationSeconds, enduranceRating: s.enduranceRating, roundsRating: s.roundsRating, sessionId, wentWell: s.wentWell || null, needsWork: s.needsWork || null, notes: s.notes || null } })),
      ...toUnlink.map(s => updateSparringMutation.mutateAsync({ id: s.id, data: { date: s.date, rounds: s.rounds, roundDurationSeconds: s.roundDurationSeconds, enduranceRating: s.enduranceRating, roundsRating: s.roundsRating, sessionId: null, wentWell: s.wentWell || null, needsWork: s.needsWork || null, notes: s.notes || null } })),
    ]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    let sessionId: number;
    if (existing) {
      const updated = await updateMutation.mutateAsync({ id: existing.id, data: formData });
      sessionId = updated.id;
    } else {
      const created = await createMutation.mutateAsync({ data: formData });
      sessionId = created.id;
    }
    await linkSparring(sessionId);
    if (showCreateSparring && inlineSparring.rounds > 0) {
      await createSparringMutation.mutateAsync({
        data: {
          date: formData.date, rounds: inlineSparring.rounds,
          roundDurationSeconds: inlineSparring.minutesPerRound * 60,
          enduranceRating: inlineSparring.enduranceRating,
          roundsRating: inlineSparring.roundsRating,
          sessionId,
          wentWell: inlineSparring.wentWell || null, needsWork: inlineSparring.needsWork || null, notes: null,
        }
      });
    }
    queryClient.invalidateQueries({ queryKey: ["/api/sparring"] });
    queryClient.invalidateQueries({ queryKey: ["/api/sessions"] });
    queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
    onOpenChange(false);
  };

  const isPending = createMutation.isPending || updateMutation.isPending || createSparringMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <div className="mb-4">
        <h2 className="text-2xl font-display font-bold">{existing ? "Edit Session" : "Log Session"}</h2>
        <p className="text-sm text-muted-foreground">Record your training details.</p>
      </div>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Session Title</label>
          <Input required value={formData.title} onChange={e => setFormData({ ...formData, title: e.target.value })} placeholder="e.g. Open Mat, Takedown Drills, Comp Prep" />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Date</label>
            <Input type="date" required value={formData.date} onChange={e => setFormData({ ...formData, date: e.target.value })} />
          </div>
          <div>
            <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Duration (min)</label>
            <Input type="number" required value={formData.durationMinutes} onChange={e => setFormData({ ...formData, durationMinutes: parseInt(e.target.value) })} />
          </div>
          <div>
            <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Session Type</label>
            <Select value={formData.sessionType} onChange={v => setFormData({ ...formData, sessionType: v as any })} options={[
              { label: '🔵 Training', value: 'training' },
              { label: '🟣 Drilling', value: 'drilling' },
              { label: '🟠 Comp Prep', value: 'competition_prep' },
              { label: '🟣 Technique', value: 'technique' },
            ]} />
          </div>
          <div>
            <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Rating (1–10)</label>
            <Select value={formData.rating.toString()} onChange={v => setFormData({ ...formData, rating: parseInt(v) })} options={Array.from({ length: 10 }, (_, i) => ({ label: `${i + 1}/10`, value: String(i + 1) }))} />
          </div>
        </div>

        <div>
          <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">What went well?</label>
          <Textarea value={formData.wentWell} onChange={e => setFormData({ ...formData, wentWell: e.target.value })} placeholder="Techniques that clicked, conditioning felt strong..." />
        </div>
        <div>
          <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">What needs work?</label>
          <Textarea value={formData.needsWork} onChange={e => setFormData({ ...formData, needsWork: e.target.value })} placeholder="Got stuck on bottom, finish pressure needs work..." />
        </div>
        <div>
          <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Notes</label>
          <Textarea value={formData.notes} onChange={e => setFormData({ ...formData, notes: e.target.value })} placeholder="Additional notes, techniques drilled, partner observations..." />
        </div>

        {/* Inline sparring */}
        <div className="border border-green-500/20 rounded-xl overflow-hidden">
          <button type="button" onClick={() => setShowCreateSparring(!showCreateSparring)}
            className="w-full flex items-center justify-between p-3 bg-green-500/5 hover:bg-green-500/10 transition-colors">
            <div className="flex items-center gap-2 text-green-400 font-bold text-sm">
              <Swords className="w-4 h-4" />
              {showCreateSparring ? "Creating sparring session" : "Log sparring in this session"}
              {showCreateSparring && <span className="bg-green-500 text-white text-[10px] px-1.5 py-0.5 rounded font-bold">ON</span>}
            </div>
            {showCreateSparring ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
          </button>
          {showCreateSparring && (
            <div className="p-3 space-y-3 border-t border-green-500/15">
              <p className="text-xs text-green-400/70">A sparring log will be created and auto-linked to this session.</p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase mb-1 block">Rounds</label>
                  <Input type="number" min="1" value={inlineSparring.rounds} onChange={e => setInlineSparring({ ...inlineSparring, rounds: parseInt(e.target.value) || 1 })} />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase mb-1 block">Min per Round</label>
                  <Input type="number" min="1" value={inlineSparring.minutesPerRound} onChange={e => setInlineSparring({ ...inlineSparring, minutesPerRound: parseInt(e.target.value) || 1 })} />
                </div>
              </div>
              <div className="space-y-3">
                <div>
                  <div className="flex justify-between mb-1">
                    <label className="text-[10px] font-bold text-muted-foreground uppercase">Endurance (1–5)</label>
                    <span className="text-xs font-black text-green-400">{inlineSparring.enduranceRating}/5</span>
                  </div>
                  <input type="range" min="1" max="5" value={inlineSparring.enduranceRating} onChange={e => setInlineSparring({ ...inlineSparring, enduranceRating: parseInt(e.target.value) })} className="w-full accent-green-500" />
                  <div className="flex justify-between text-[10px] text-muted-foreground"><span>Gassed</span><span>Iron lungs</span></div>
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <label className="text-[10px] font-bold text-muted-foreground uppercase">Performance (1–5)</label>
                    <span className="text-xs font-black text-blue-400">{inlineSparring.roundsRating}/5</span>
                  </div>
                  <input type="range" min="1" max="5" value={inlineSparring.roundsRating} onChange={e => setInlineSparring({ ...inlineSparring, roundsRating: parseInt(e.target.value) })} className="w-full accent-blue-500" />
                  <div className="flex justify-between text-[10px] text-muted-foreground"><span>Rough</span><span>Dominant</span></div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Link existing sparring */}
        {sameDateSparring.length > 0 && (
          <div className="border border-border/40 rounded-xl overflow-hidden">
            <button type="button" onClick={() => setShowSparringPicker(!showSparringPicker)}
              className="w-full flex items-center justify-between p-3 bg-secondary/30 hover:bg-secondary/50 transition-colors">
              <span className="text-sm font-bold flex items-center gap-2">
                <Swords className="w-4 h-4 text-muted-foreground" /> Link existing sparring from same day
              </span>
              {showSparringPicker ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
            </button>
            {showSparringPicker && (
              <div className="p-3 space-y-2 border-t border-border/30">
                {sameDateSparring.map(s => (
                  <label key={s.id} className="flex items-center gap-3 cursor-pointer hover:bg-white/3 rounded-lg p-2 transition-colors">
                    <input type="checkbox" checked={selectedSparringIds.has(s.id)} onChange={() => toggleSparring(s.id)} className="accent-primary rounded w-4 h-4" />
                    <span className="text-sm">{s.rounds} rounds × {s.roundDurationSeconds / 60}min</span>
                  </label>
                ))}
              </div>
            )}
          </div>
        )}

        <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white" disabled={isPending}>
          {isPending ? "Saving..." : existing ? "Save Changes" : "Log Session"}
        </Button>
      </form>
    </Dialog>
  );
}
