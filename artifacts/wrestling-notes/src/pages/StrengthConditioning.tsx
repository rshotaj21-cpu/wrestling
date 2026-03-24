import { useState } from "react";
import {
  useGetStrengthConditioningSessions, useCreateStrengthConditioningSession,
  useUpdateStrengthConditioningSession, useDeleteStrengthConditioningSession,
  useGetScPrograms, useCreateScProgram, useUpdateScProgram, useDeleteScProgram,
  StrengthConditioningSession, ScProgram,
} from "@workspace/api-client-react";
import { Dumbbell, Plus, Trash2, Edit2, Flame, Clock, Zap, ChevronDown, ChevronUp, CalendarDays, CheckCircle2, Circle, Trophy, Target, Link2, Sparkles, Loader2, Info, ChevronRight } from "lucide-react";
import { Dialog, Input, Textarea, Select, Button } from "@/components/ui/DialogComponents";
import { formatDate } from "@/lib/utils";
import { useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";

const TYPE_META: Record<string, { label: string; color: string; border: string; bg: string; badge: string }> = {
  strength:     { label: "Strength",     color: "text-blue-400",   border: "border-l-blue-500",   bg: "bg-blue-500/10",   badge: "bg-blue-500/15 text-blue-400 border-blue-500/30" },
  power:        { label: "Power",        color: "text-orange-400", border: "border-l-orange-500", bg: "bg-orange-500/10", badge: "bg-orange-500/15 text-orange-400 border-orange-500/30" },
  conditioning: { label: "Conditioning", color: "text-red-400",    border: "border-l-red-500",    bg: "bg-red-500/10",    badge: "bg-red-500/15 text-red-400 border-red-500/30" },
  mixed:        { label: "Mixed",        color: "text-purple-400", border: "border-l-purple-500", bg: "bg-purple-500/10", badge: "bg-purple-500/15 text-purple-400 border-purple-500/30" },
};

const FOCUS_PRESETS = [
  "Lower Body Strength", "Upper Body Pulling", "Upper Body Pushing",
  "Explosive Power", "Conditioning Intervals", "Full Body",
  "Posterior Chain", "Core & Stability", "Sprint Work", "Circuits",
];

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const DAY_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function parseWeeklyPlan(json: string | null | undefined): any {
  try { return json ? JSON.parse(json) : null; } catch { return null; }
}

function RpeBar({ value }: { value: number }) {
  return (
    <div>
      <div className="flex justify-between mb-1">
        <span className="text-xs font-bold uppercase text-muted-foreground flex items-center gap-1"><Flame className="w-3 h-3" /> Effort (RPE)</span>
        <span className={`text-sm font-black ${value >= 8 ? "text-red-400" : value >= 6 ? "text-orange-400" : "text-yellow-400"}`}>{value}/10</span>
      </div>
      <div className="h-3 bg-secondary/50 rounded-full overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${(value / 10) * 100}%` }}
          transition={{ duration: 0.6 }}
          className={`h-full rounded-full ${value >= 8 ? "bg-red-400" : value >= 6 ? "bg-orange-400" : "bg-yellow-400"}`}
        />
      </div>
    </div>
  );
}

export default function StrengthConditioning() {
  const { data: sessions, isLoading } = useGetStrengthConditioningSessions();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editSession, setEditSession] = useState<StrengthConditioningSession | null>(null);
  const [filterType, setFilterType] = useState<string>("all");
  const [activeTab, setActiveTab] = useState<"log" | "programs">("log");

  const filtered = sessions?.filter(s => filterType === "all" || s.sessionType === filterType) || [];
  const totalMinutes = sessions?.reduce((acc, s) => acc + s.durationMinutes, 0) || 0;
  const totalHours = Math.round((totalMinutes / 60) * 10) / 10;
  const avgRpe = sessions?.length ? Math.round((sessions.reduce((a, s) => a + s.rpe, 0) / sessions.length) * 10) / 10 : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-black uppercase italic flex items-center gap-2">
            <Dumbbell className="w-8 h-8 text-blue-400" /> S&C
          </h1>
          <p className="text-muted-foreground text-sm">Strength, power and conditioning.</p>
        </div>
        {activeTab === "log" && (
          <Button onClick={() => setIsAddOpen(true)} className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white">
            <Plus className="w-5 h-5 mr-2" /> Log S&C
          </Button>
        )}
      </div>

      <div className="flex gap-2 p-1 bg-secondary/50 rounded-xl w-fit">
        <button onClick={() => setActiveTab("log")} className={`px-5 py-2.5 rounded-lg text-sm font-bold transition-all flex items-center gap-2 ${activeTab === "log" ? "bg-card text-foreground shadow" : "text-muted-foreground hover:text-foreground"}`}>
          <Flame className="w-4 h-4" /> Session Log
          {sessions && sessions.length > 0 && <span className="bg-blue-500/20 text-blue-400 text-xs px-1.5 py-0.5 rounded-full">{sessions.length}</span>}
        </button>
        <button onClick={() => setActiveTab("programs")} className={`px-5 py-2.5 rounded-lg text-sm font-bold transition-all flex items-center gap-2 ${activeTab === "programs" ? "bg-card text-foreground shadow" : "text-muted-foreground hover:text-foreground"}`}>
          <Target className="w-4 h-4" /> Programs
        </button>
      </div>

      {activeTab === "log" && (
        <>
          {sessions && sessions.length > 0 && (
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-blue-500/10 border border-blue-500/20 rounded-2xl p-3 text-center">
                <div className="text-2xl font-display font-black text-blue-400">{sessions.length}</div>
                <div className="text-[10px] font-bold uppercase text-muted-foreground mt-0.5">Sessions</div>
              </div>
              <div className="bg-blue-500/10 border border-blue-500/20 rounded-2xl p-3 text-center">
                <div className="text-2xl font-display font-black text-blue-400">{totalHours}h</div>
                <div className="text-[10px] font-bold uppercase text-muted-foreground mt-0.5">Total Time</div>
              </div>
              <div className="bg-blue-500/10 border border-blue-500/20 rounded-2xl p-3 text-center">
                <div className="text-2xl font-display font-black text-orange-400">{avgRpe}/10</div>
                <div className="text-[10px] font-bold uppercase text-muted-foreground mt-0.5">Avg RPE</div>
              </div>
            </div>
          )}

          <div className="flex gap-2 flex-wrap">
            {[{ value: "all", label: "All" }, { value: "strength", label: "💪 Strength" }, { value: "power", label: "⚡ Power" }, { value: "conditioning", label: "🔥 Conditioning" }, { value: "mixed", label: "🌀 Mixed" }].map(opt => (
              <button key={opt.value} onClick={() => setFilterType(opt.value)}
                className={`px-4 py-2 rounded-full text-sm font-bold transition-all ${filterType === opt.value ? "bg-foreground text-background" : "bg-secondary text-muted-foreground hover:text-foreground"}`}>
                {opt.label}
              </button>
            ))}
          </div>

          {isLoading ? (
            <div className="space-y-4">{[1,2,3].map(i => <div key={i} className="h-40 bg-card rounded-2xl animate-pulse" />)}</div>
          ) : (
            <div className="grid gap-4">
              <AnimatePresence>
                {filtered.map(session => <SCCard key={session.id} session={session} onEdit={() => setEditSession(session)} />)}
                {filtered.length === 0 && (
                  <div className="text-center py-12 text-muted-foreground bg-card/50 rounded-3xl border border-dashed border-border/50">
                    <Dumbbell className="w-12 h-12 mx-auto mb-4 opacity-20" />
                    <p>No S&C sessions logged yet. Hit the gym!</p>
                  </div>
                )}
              </AnimatePresence>
            </div>
          )}
        </>
      )}

      {activeTab === "programs" && <ProgramsTab />}

      <SCDialog open={isAddOpen} onOpenChange={setIsAddOpen} />
      {editSession && <SCDialog open={!!editSession} onOpenChange={() => setEditSession(null)} existing={editSession} />}
    </div>
  );
}

function ProgramsTab() {
  const { data: programs, isLoading } = useGetScPrograms();
  const deleteM = useDeleteScProgram();
  const updateM = useUpdateScProgram();
  const queryClient = useQueryClient();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editProgram, setEditProgram] = useState<ScProgram | null>(null);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const activeProgram = programs?.find(p => p.isActive);

  const setActive = async (program: ScProgram) => {
    await Promise.all((programs || []).map(p =>
      updateM.mutateAsync({ id: p.id, data: { name: p.name, description: p.description || null, durationWeeks: p.durationWeeks, isActive: p.id === program.id, weeklyPlan: p.weeklyPlan || null } })
    ));
    queryClient.invalidateQueries({ queryKey: ["/api/sc-programs"] });
  };

  const handleDelete = (id: number) => {
    if (confirm("Delete this program?")) {
      deleteM.mutate({ id }, { onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/sc-programs"] }) });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="font-display font-bold text-xl">Training Programs</h2>
          <p className="text-sm text-muted-foreground">Multi-week plans with day-by-day programming.</p>
        </div>
        <Button onClick={() => setIsAddOpen(true)} className="bg-blue-600 hover:bg-blue-700 text-white">
          <Plus className="w-4 h-4 mr-2" /> New Program
        </Button>
      </div>

      {activeProgram && (
        <div className="bg-blue-500/10 border border-blue-500/30 rounded-2xl p-4">
          <div className="flex items-center gap-2 mb-1"><Trophy className="w-4 h-4 text-blue-400" /><span className="text-xs font-bold text-blue-400 uppercase">Active Program</span></div>
          <h3 className="text-xl font-bold">{activeProgram.name}</h3>
          <p className="text-sm text-muted-foreground">{activeProgram.durationWeeks} weeks{activeProgram.description ? ` · ${activeProgram.description}` : ""}</p>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-3">{[1,2].map(i => <div key={i} className="h-24 bg-card rounded-2xl animate-pulse" />)}</div>
      ) : (programs || []).length === 0 ? (
        <div className="text-center py-16 text-muted-foreground bg-card/50 rounded-3xl border border-dashed border-border/50">
          <Target className="w-12 h-12 mx-auto mb-4 opacity-20" />
          <p className="font-bold text-lg">No programs yet.</p>
          <p className="text-sm mt-1">Build a multi-week strength plan with day-by-day workouts.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {(programs || []).map(program => {
            const weeklyData = parseWeeklyPlan(program.weeklyPlan);
            const expanded = expandedId === program.id;
            const activeDaysCount = weeklyData?.weeks?.reduce((total: number, w: any) =>
              total + (w.days ? Object.values(w.days).filter((d: any) => d.active).length : 0), 0) || 0;

            return (
              <motion.div key={program.id} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }}
                className={`bg-card border rounded-2xl overflow-hidden transition-all ${program.isActive ? "border-blue-500/40" : "border-border/50"}`}>
                <div className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <button onClick={() => setActive(program)} title={program.isActive ? "Active" : "Set active"}
                        className={`mt-1 shrink-0 transition-colors ${program.isActive ? "text-blue-400" : "text-muted-foreground hover:text-blue-400"}`}>
                        {program.isActive ? <CheckCircle2 className="w-5 h-5" /> : <Circle className="w-5 h-5" />}
                      </button>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-bold text-lg">{program.name}</h3>
                          {program.isActive && <span className="text-[10px] font-bold bg-blue-500 text-white px-2 py-0.5 rounded-full uppercase">Active</span>}
                        </div>
                        <div className="flex items-center gap-3 text-sm text-muted-foreground mt-0.5 flex-wrap">
                          <span className="flex items-center gap-1"><CalendarDays className="w-3.5 h-3.5" /> {program.durationWeeks} weeks</span>
                          {activeDaysCount > 0 && <span>{activeDaysCount} training days planned</span>}
                          {program.description && <span className="truncate">{program.description}</span>}
                        </div>
                        <div className="flex gap-1 mt-2 flex-wrap">
                          {Array.from({ length: program.durationWeeks }, (_, i) => {
                            const weekData = weeklyData?.weeks?.[i];
                            const activeDays = weekData?.days ? Object.values(weekData.days).filter((d: any) => d.active).length : 0;
                            return (
                              <div key={i} title={`Week ${i + 1}${activeDays ? ` · ${activeDays} days` : ''}`}
                                className={`w-6 h-6 rounded-md flex items-center justify-center text-[9px] font-bold ${activeDays > 0 ? "bg-blue-500/20 border border-blue-500/40 text-blue-400" : "bg-secondary/50 border border-border/40 text-muted-foreground"}`}>
                                {i + 1}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <button onClick={() => setExpandedId(expanded ? null : program.id)} className="p-2 text-muted-foreground hover:text-foreground hover:bg-white/5 rounded-lg">
                        {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>
                      <button onClick={() => setEditProgram(program)} className="p-2 text-muted-foreground hover:text-foreground hover:bg-white/5 rounded-lg opacity-60 hover:opacity-100"><Edit2 className="w-4 h-4" /></button>
                      <button onClick={() => handleDelete(program.id)} className="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg opacity-60 hover:opacity-100"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </div>
                </div>

                {expanded && weeklyData?.weeks && (
                  <div className="border-t border-border/30 px-4 pb-4 pt-3 space-y-4">
                    {weeklyData.weeks.map((week: any, wi: number) => {
                      const activeDays = DAYS.filter(d => week.days?.[d]?.active);
                      return (
                        <div key={wi}>
                          <div className="text-xs font-bold text-blue-400 uppercase mb-2">Week {week.week}</div>
                          {activeDays.length === 0 ? (
                            <p className="text-sm text-muted-foreground italic">No days planned yet.</p>
                          ) : (
                            <div className="grid sm:grid-cols-2 gap-2">
                              {activeDays.map(day => {
                                const dayData = week.days[day];
                                return (
                                  <div key={day} className="bg-secondary/30 rounded-xl p-3">
                                    <div className="text-xs font-bold text-foreground mb-1 flex items-center gap-2">
                                      {day}
                                      {dayData.focus && <span className="text-[10px] text-blue-400 font-bold bg-blue-500/10 px-1.5 py-0.5 rounded">{dayData.focus}</span>}
                                    </div>
                                    {dayData.workout ? (
                                      <pre className="text-xs text-muted-foreground whitespace-pre-wrap font-sans">{dayData.workout}</pre>
                                    ) : (
                                      <p className="text-xs text-muted-foreground italic">No exercises added.</p>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      )}

      <ProgramDialog open={isAddOpen} onOpenChange={setIsAddOpen} />
      {editProgram && <ProgramDialog open={!!editProgram} onOpenChange={() => setEditProgram(null)} existing={editProgram} />}
    </div>
  );
}

type DayPlan = { active: boolean; focus: string; workout: string };
type WeekPlan = { week: number; days: Record<string, DayPlan> };

const emptyDayPlan = (): DayPlan => ({ active: false, focus: "", workout: "" });
const emptyWeek = (weekNum: number): WeekPlan => ({
  week: weekNum,
  days: Object.fromEntries(DAYS.map(d => [d, emptyDayPlan()]))
});

const EXPERIENCE_OPTIONS = [
  { value: "beginner",     label: "Beginner",     desc: "< 2 years lifting" },
  { value: "intermediate", label: "Intermediate",  desc: "2–5 years" },
  { value: "advanced",     label: "Advanced",      desc: "5+ years" },
  { value: "elite",        label: "Elite",         desc: "Competitive athlete" },
];

const GOAL_OPTIONS = [
  { value: "max_strength", label: "Max Strength",   desc: "Heavier loads, triples & doubles", emoji: "🏋️" },
  { value: "power",        label: "Explosive Power", desc: "Speed-strength, power cleans",    emoji: "⚡" },
  { value: "in_season",    label: "In-Season",       desc: "Maintain, avoid fatigue",          emoji: "🤼" },
  { value: "peak",         label: "Pre-Comp Peak",   desc: "Taper & sharpen for competition",  emoji: "🏆" },
  { value: "fitness",      label: "Base Fitness",    desc: "General strength & conditioning",  emoji: "💪" },
];

const PR_FIELDS = [
  { key: "squat",       label: "Back Squat" },
  { key: "deadlift",    label: "Deadlift" },
  { key: "bench",       label: "Bench Press" },
  { key: "powerClean",  label: "Power Clean" },
  { key: "rdl",         label: "Romanian Deadlift" },
  { key: "ohp",         label: "Overhead Press" },
] as const;

function ProgramDialog({ open, onOpenChange, existing }: { open: boolean; onOpenChange: (o: boolean) => void; existing?: ScProgram }) {
  const existingPlan = parseWeeklyPlan(existing?.weeklyPlan);
  const numWeeks = existing?.durationWeeks || 4;

  const buildWeeks = (n: number, plan: any): WeekPlan[] =>
    Array.from({ length: n }, (_, i) => {
      const saved = plan?.weeks?.[i];
      return {
        week: i + 1,
        days: Object.fromEntries(DAYS.map(d => [d, saved?.days?.[d] || emptyDayPlan()]))
      };
    });

  const [formData, setFormData] = useState({
    name: existing?.name || "",
    description: existing?.description || "",
    durationWeeks: numWeeks,
    isActive: existing?.isActive || false,
  });
  const [weeks, setWeeks] = useState<WeekPlan[]>(buildWeeks(numWeeks, existingPlan));
  const [selectedWeek, setSelectedWeek] = useState(0);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  const [profile, setProfile] = useState({
    experienceLevel: "intermediate",
    primaryGoal: "power",
    daysPerWeek: 3,
  });
  const [prs, setPrs] = useState<Record<string, string>>({
    squat: "", deadlift: "", bench: "", powerClean: "", rdl: "", ohp: "",
  });
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiError, setAiError] = useState("");
  const [aiGenerated, setAiGenerated] = useState(false);
  const [showProfile, setShowProfile] = useState(true);
  const [showPlan, setShowPlan] = useState(false);

  const createM = useCreateScProgram();
  const updateM = useUpdateScProgram();
  const queryClient = useQueryClient();

  const updateDuration = (n: number) => {
    setFormData(prev => ({ ...prev, durationWeeks: n }));
    setWeeks(prev => buildWeeks(n, { weeks: prev }));
    if (selectedWeek >= n) setSelectedWeek(0);
  };

  const toggleDay = (day: string) => {
    setWeeks(prev => prev.map((w, i) => i !== selectedWeek ? w : {
      ...w, days: { ...w.days, [day]: { ...w.days[day], active: !w.days[day].active } }
    }));
    if (selectedDay === day && weeks[selectedWeek]?.days[day]?.active) setSelectedDay(null);
    else setSelectedDay(day);
  };

  const updateDayField = (day: string, field: keyof DayPlan, value: string | boolean) => {
    setWeeks(prev => prev.map((w, i) => i !== selectedWeek ? w : {
      ...w, days: { ...w.days, [day]: { ...w.days[day], [field]: value } }
    }));
  };

  const generatePlan = async () => {
    if (!formData.name) { setAiError("Enter a program name first."); return; }
    setAiGenerating(true);
    setAiError("");
    try {
      const parsedPrs: Record<string, number> = {};
      for (const f of PR_FIELDS) {
        const v = parseFloat(prs[f.key]);
        if (!isNaN(v) && v > 0) parsedPrs[f.key] = v;
      }
      const res = await fetch("/api/programs/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.name,
          durationWeeks: formData.durationWeeks,
          daysPerWeek: profile.daysPerWeek,
          experienceLevel: profile.experienceLevel,
          primaryGoal: profile.primaryGoal,
          prs: parsedPrs,
        }),
      });
      if (!res.ok) throw new Error("AI failed");
      const data = await res.json();
      if (data.weeks) {
        setWeeks(buildWeeks(formData.durationWeeks, data));
        setAiGenerated(true);
        setShowPlan(true);
        setShowProfile(false);
      }
    } catch {
      setAiError("AI generation failed. You can still plan the program manually below.");
      setShowPlan(true);
    } finally {
      setAiGenerating(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const weeklyPlan = JSON.stringify({ weeks });
    const payload = {
      name: formData.name,
      description: formData.description || null,
      durationWeeks: formData.durationWeeks,
      isActive: formData.isActive,
      weeklyPlan,
    };
    const invalidate = () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sc-programs"] });
      onOpenChange(false);
    };
    if (existing) { updateM.mutate({ id: existing.id, data: payload }, { onSuccess: invalidate }); }
    else { createM.mutate({ data: payload }, { onSuccess: invalidate }); }
  };

  const isPending = createM.isPending || updateM.isPending;
  const curWeek = weeks[selectedWeek];
  const hasAnyPr = Object.values(prs).some(v => v && parseFloat(v) > 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <div className="mb-4">
        <h2 className="text-2xl font-display font-bold">{existing ? "Edit Program" : "New Program"}</h2>
        <p className="text-sm text-muted-foreground">Build a smart, periodised plan tailored to your PRs and goals.</p>
      </div>
      <form onSubmit={handleSubmit} className="space-y-4">

        {/* Name + Duration + Active */}
        <div>
          <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Program Name</label>
          <Input required value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} placeholder="e.g. 6-Week Comp Prep, Off-Season Power Block" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Duration</label>
            <Select value={formData.durationWeeks.toString()} onChange={v => updateDuration(parseInt(v))}
              options={[2,3,4,5,6,8,10,12,16].map(w => ({ label: `${w} weeks`, value: String(w) }))} />
          </div>
          <div className="flex items-end">
            <button type="button" onClick={() => setFormData(prev => ({ ...prev, isActive: !prev.isActive }))}
              className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border font-bold text-sm transition-all ${formData.isActive ? "bg-blue-500/20 border-blue-500/40 text-blue-400" : "bg-secondary/30 border-border/40 text-muted-foreground hover:border-border"}`}>
              {formData.isActive ? <CheckCircle2 className="w-4 h-4" /> : <Circle className="w-4 h-4" />}
              {formData.isActive ? "Active" : "Set Active"}
            </button>
          </div>
        </div>
        <div>
          <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Description (optional)</label>
          <Input value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} placeholder="e.g. Wrestling comp season power focus" />
        </div>

        {/* Athlete Profile Section */}
        <div className="border border-blue-500/20 rounded-2xl overflow-hidden">
          <button type="button" onClick={() => setShowProfile(!showProfile)}
            className="w-full flex items-center justify-between p-4 bg-blue-500/5 hover:bg-blue-500/10 transition-colors">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-400" />
              <span className="font-bold text-sm">Athlete Profile & PRs</span>
              <span className="text-[10px] bg-blue-500/20 text-blue-400 px-1.5 py-0.5 rounded-full font-bold">For AI generation</span>
            </div>
            {showProfile ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
          </button>

          {showProfile && (
            <div className="p-4 space-y-4 border-t border-blue-500/10">
              {/* Experience */}
              <div>
                <label className="text-xs font-bold text-muted-foreground uppercase mb-2 block">Experience Level</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {EXPERIENCE_OPTIONS.map(opt => (
                    <button key={opt.value} type="button" onClick={() => setProfile(p => ({ ...p, experienceLevel: opt.value }))}
                      className={`p-2.5 rounded-xl border text-left transition-all ${profile.experienceLevel === opt.value ? "bg-blue-500/15 border-blue-500/40 text-blue-400" : "bg-secondary/30 border-border/40 text-muted-foreground hover:border-border"}`}>
                      <div className={`text-xs font-bold ${profile.experienceLevel === opt.value ? "text-blue-400" : "text-foreground"}`}>{opt.label}</div>
                      <div className="text-[10px] text-muted-foreground">{opt.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Goal */}
              <div>
                <label className="text-xs font-bold text-muted-foreground uppercase mb-2 block">Primary Goal</label>
                <div className="space-y-1.5">
                  {GOAL_OPTIONS.map(opt => (
                    <button key={opt.value} type="button" onClick={() => setProfile(p => ({ ...p, primaryGoal: opt.value }))}
                      className={`w-full flex items-center gap-3 p-2.5 rounded-xl border text-left transition-all ${profile.primaryGoal === opt.value ? "bg-blue-500/15 border-blue-500/40" : "bg-secondary/30 border-border/40 hover:border-border"}`}>
                      <span className="text-lg leading-none">{opt.emoji}</span>
                      <div>
                        <div className={`text-xs font-bold ${profile.primaryGoal === opt.value ? "text-blue-400" : "text-foreground"}`}>{opt.label}</div>
                        <div className="text-[10px] text-muted-foreground">{opt.desc}</div>
                      </div>
                      {profile.primaryGoal === opt.value && <CheckCircle2 className="w-4 h-4 text-blue-400 ml-auto shrink-0" />}
                    </button>
                  ))}
                </div>
              </div>

              {/* Training days per week */}
              <div>
                <label className="text-xs font-bold text-muted-foreground uppercase mb-2 block">S&C Sessions Per Week</label>
                <div className="flex gap-2">
                  {[2, 3, 4, 5].map(n => (
                    <button key={n} type="button" onClick={() => setProfile(p => ({ ...p, daysPerWeek: n }))}
                      className={`flex-1 py-2.5 rounded-xl border font-bold text-sm transition-all ${profile.daysPerWeek === n ? "bg-blue-500/20 border-blue-500/40 text-blue-400" : "bg-secondary/30 border-border/40 text-muted-foreground hover:border-border"}`}>
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              {/* PRs */}
              <div>
                <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block flex items-center gap-1.5">
                  1 Rep Max PRs (kg) <span className="text-muted-foreground font-normal normal-case">— optional, used to calculate loads</span>
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {PR_FIELDS.map(f => (
                    <div key={f.key}>
                      <label className="text-[10px] text-muted-foreground mb-1 block">{f.label}</label>
                      <div className="relative">
                        <Input
                          type="number"
                          min="0"
                          step="2.5"
                          value={prs[f.key]}
                          onChange={e => setPrs(prev => ({ ...prev, [f.key]: e.target.value }))}
                          placeholder="kg"
                        />
                      </div>
                    </div>
                  ))}
                </div>
                {!hasAnyPr && (
                  <p className="text-[10px] text-muted-foreground mt-1.5 flex items-center gap-1">
                    <Info className="w-3 h-3" /> Without PRs, the AI will use RPE ratings instead of % loads.
                  </p>
                )}
              </div>

              {aiError && <p className="text-red-400 text-xs flex items-center gap-1"><Info className="w-3 h-3" />{aiError}</p>}

              <button type="button" onClick={generatePlan} disabled={aiGenerating || !formData.name}
                className="w-full flex items-center justify-center gap-2 py-3 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white font-bold rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-blue-500/20">
                {aiGenerating
                  ? <><Loader2 className="w-4 h-4 animate-spin" /> Generating your program...</>
                  : <><Sparkles className="w-4 h-4" /> Generate Full Program with AI</>}
              </button>
              {!aiGenerating && (
                <button type="button" onClick={() => { setShowPlan(true); setShowProfile(false); }}
                  className="w-full text-xs text-muted-foreground hover:text-foreground text-center py-1 transition-colors">
                  Skip — plan manually instead →
                </button>
              )}
            </div>
          )}
        </div>

        {/* Weekly Plan Section */}
        <div className="border border-border/40 rounded-2xl overflow-hidden">
          <button type="button" onClick={() => setShowPlan(!showPlan)}
            className="w-full flex items-center justify-between p-4 bg-secondary/20 hover:bg-secondary/30 transition-colors">
            <div className="flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-muted-foreground" />
              <span className="font-bold text-sm">Weekly Plan</span>
              {aiGenerated && <span className="text-[10px] bg-green-500/20 text-green-400 px-1.5 py-0.5 rounded-full font-bold">✓ AI Generated</span>}
            </div>
            {showPlan ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
          </button>

          {showPlan && (
            <div className="p-4 border-t border-border/30 space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {weeks.map((w, i) => {
                  const daysActive = Object.values(w.days).filter(d => d.active).length;
                  return (
                    <button key={i} type="button" onClick={() => { setSelectedWeek(i); setSelectedDay(null); }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${selectedWeek === i ? "bg-blue-500/20 text-blue-400 border border-blue-500/30" : "bg-secondary/50 text-muted-foreground hover:text-foreground"}`}>
                      Wk {i + 1}
                      {daysActive > 0 && <span className="w-1.5 h-1.5 bg-blue-400 rounded-full" />}
                    </button>
                  );
                })}
              </div>

              <div className="bg-secondary/20 border border-border/40 rounded-xl p-3">
                <p className="text-[10px] font-bold text-muted-foreground uppercase mb-2">Week {selectedWeek + 1} — Training days</p>
                <div className="grid grid-cols-7 gap-1 mb-3">
                  {DAYS.map((day, i) => {
                    const isActive = curWeek?.days[day]?.active;
                    return (
                      <button key={day} type="button" onClick={() => { toggleDay(day); setSelectedDay(day); }}
                        className={`py-2 rounded-lg text-[10px] font-bold transition-all text-center ${isActive ? "bg-blue-500 text-white" : "bg-secondary/50 text-muted-foreground hover:bg-secondary"}`}>
                        {DAY_SHORT[i]}
                      </button>
                    );
                  })}
                </div>

                {selectedDay && curWeek?.days[selectedDay]?.active && (
                  <div className="space-y-2 border-t border-border/30 pt-3">
                    <div className="text-xs font-bold text-blue-400">{selectedDay}</div>
                    <div>
                      <label className="text-[10px] font-bold text-muted-foreground uppercase mb-1 block">Session Focus</label>
                      <Input value={curWeek.days[selectedDay].focus}
                        onChange={e => updateDayField(selectedDay, "focus", e.target.value)}
                        placeholder="e.g. Lower Body Power, Upper Pull" />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-muted-foreground uppercase mb-1 block">Exercises</label>
                      <textarea
                        value={curWeek.days[selectedDay].workout}
                        onChange={e => updateDayField(selectedDay, "workout", e.target.value)}
                        rows={6}
                        placeholder={"Back Squat: 4×5 @80% (112kg)\nDeadlift: 3×3 @85% (128kg)\nRDL: 3×8 @60% (72kg)"}
                        className="w-full px-3 py-2 bg-secondary/50 border border-border/50 rounded-xl text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-blue-500/50 resize-none font-mono"
                      />
                    </div>
                  </div>
                )}

                {!selectedDay && (
                  <p className="text-xs text-muted-foreground text-center italic py-2">
                    {Object.values(curWeek?.days || {}).some(d => d.active)
                      ? "Click a day above to view or edit its workout"
                      : "Click a day to enable it and add exercises"}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white" disabled={isPending}>
          {isPending ? "Saving..." : existing ? "Save Program" : "Create Program"}
        </Button>
      </form>
    </Dialog>
  );
}

function SCCard({ session, onEdit }: { session: StrengthConditioningSession; onEdit: () => void }) {
  const { data: programs } = useGetScPrograms();
  const deleteMutation = useDeleteStrengthConditioningSession();
  const queryClient = useQueryClient();
  const [expanded, setExpanded] = useState(false);
  const meta = TYPE_META[session.sessionType] || TYPE_META.mixed;
  const linkedProgram = programs?.find(p => p.id === session.programId);

  const handleDelete = () => {
    if (confirm("Delete this session?")) {
      deleteMutation.mutate({ id: session.id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ["/api/strength-conditioning"] });
          queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
        }
      });
    }
  };

  const hasExtra = session.exercises || session.conditioningType || session.wentWell || session.needsWork || session.notes;

  return (
    <motion.div layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
      className={`bg-card border-l-4 ${meta.border} border border-border/50 rounded-2xl overflow-hidden group transition-all hover:border-white/20`}>
      <div className="p-5">
        <div className="flex justify-between items-start mb-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <span className={`px-2 py-0.5 rounded text-xs font-bold uppercase border ${meta.badge}`}>{meta.label}</span>
              {linkedProgram && (
                <span className="px-2 py-0.5 rounded text-xs font-bold border bg-blue-500/10 text-blue-400 border-blue-500/20 flex items-center gap-1">
                  <Link2 className="w-3 h-3" /> {linkedProgram.name}
                </span>
              )}
            </div>
            <h3 className="text-xl font-bold">{session.sessionFocus}</h3>
            <div className="flex flex-wrap gap-x-4 gap-y-0.5 text-sm text-muted-foreground mt-1">
              <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {formatDate(session.date)}</span>
              <span className="flex items-center gap-1"><Zap className="w-3.5 h-3.5" /> {session.durationMinutes} min</span>
            </div>
          </div>
          <div className="flex gap-1 ml-2 opacity-60 hover:opacity-100 transition-opacity">
            <button onClick={onEdit} className="p-2 text-muted-foreground hover:text-foreground hover:bg-white/5 rounded-lg"><Edit2 className="w-4 h-4" /></button>
            <button onClick={handleDelete} className="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg"><Trash2 className="w-4 h-4" /></button>
          </div>
        </div>

        <RpeBar value={session.rpe} />

        {session.conditioningType && (
          <div className="mt-3 bg-red-500/5 border border-red-500/10 rounded-xl p-3">
            <div className="text-xs font-bold text-red-400 uppercase mb-1">Conditioning</div>
            <div className="text-sm font-bold">{session.conditioningType}</div>
            {session.conditioningDetails && <p className="text-xs text-muted-foreground mt-1">{session.conditioningDetails}</p>}
            {session.conditioningEffort && <p className="text-xs text-red-400 mt-1 font-bold">Effort: {session.conditioningEffort}/10</p>}
          </div>
        )}

        {hasExtra && (
          <button onClick={() => setExpanded(!expanded)} className="mt-3 flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors">
            {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            {expanded ? "Hide details" : "Show details"}
          </button>
        )}
      </div>

      {expanded && (
        <div className="px-5 pb-5 space-y-3 border-t border-border/30 pt-4">
          {session.exercises && (
            <div className="bg-secondary/30 rounded-xl p-3">
              <div className="text-xs font-bold uppercase text-muted-foreground mb-2">Exercises</div>
              <pre className="text-sm text-foreground whitespace-pre-wrap font-sans">{session.exercises}</pre>
            </div>
          )}
          <div className="grid sm:grid-cols-2 gap-3">
            {session.wentWell && (
              <div className="bg-emerald-500/5 border border-emerald-500/10 rounded-xl p-3">
                <div className="text-xs font-bold text-emerald-400 uppercase mb-1">✓ Felt Strong</div>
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
          {session.notes && (
            <div className="bg-secondary/30 rounded-xl p-3">
              <div className="text-xs font-bold uppercase text-muted-foreground mb-1">Notes</div>
              <p className="text-sm text-muted-foreground">{session.notes}</p>
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
}

function SCDialog({ open, onOpenChange, existing }: { open: boolean; onOpenChange: (o: boolean) => void; existing?: StrengthConditioningSession }) {
  const { data: programs } = useGetScPrograms();
  const [formData, setFormData] = useState({
    date: existing?.date || new Date().toISOString().split('T')[0],
    sessionType: (existing?.sessionType || "strength") as any,
    sessionFocus: existing?.sessionFocus || "",
    durationMinutes: existing?.durationMinutes || 60,
    rpe: existing?.rpe || 7,
    exercises: existing?.exercises || "",
    conditioningType: existing?.conditioningType || "",
    conditioningDetails: existing?.conditioningDetails || "",
    conditioningEffort: existing?.conditioningEffort || undefined as number | undefined,
    wentWell: existing?.wentWell || "",
    needsWork: existing?.needsWork || "",
    notes: existing?.notes || "",
    programId: existing?.programId || null as number | null,
  });

  const createMutation = useCreateStrengthConditioningSession();
  const updateMutation = useUpdateStrengthConditioningSession();
  const queryClient = useQueryClient();

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["/api/strength-conditioning"] });
    queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
    onOpenChange(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...formData,
      exercises: formData.exercises || null,
      conditioningType: formData.conditioningType || null,
      conditioningDetails: formData.conditioningDetails || null,
      conditioningEffort: formData.conditioningEffort || null,
      wentWell: formData.wentWell || null,
      needsWork: formData.needsWork || null,
      notes: formData.notes || null,
      programId: formData.programId || null,
    };
    if (existing) { updateMutation.mutate({ id: existing.id, data: payload }, { onSuccess: invalidate }); }
    else { createMutation.mutate({ data: payload }, { onSuccess: invalidate }); }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;
  const showConditioning = formData.sessionType === "conditioning" || formData.sessionType === "mixed";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <div className="mb-4">
        <h2 className="text-2xl font-display font-bold">{existing ? "Edit S&C Session" : "Log S&C Session"}</h2>
        <p className="text-sm text-muted-foreground">Track your gym and conditioning work.</p>
      </div>
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Program link */}
        {programs && programs.length > 0 && (
          <div>
            <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block flex items-center gap-1.5"><Link2 className="w-3 h-3" /> Link to Program (optional)</label>
            <select value={formData.programId?.toString() || ""}
              onChange={e => setFormData({ ...formData, programId: e.target.value ? parseInt(e.target.value) : null })}
              className="w-full px-3 py-2.5 bg-secondary/50 border border-border/50 rounded-xl text-sm text-foreground outline-none focus:border-blue-500/50">
              <option value="">— No program —</option>
              {programs.map(p => <option key={p.id} value={p.id}>{p.name}{p.isActive ? " (Active)" : ""}</option>)}
            </select>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Session Type</label>
            <Select value={formData.sessionType} onChange={v => setFormData({ ...formData, sessionType: v as any })}
              options={[{ label: '💪 Strength', value: 'strength' }, { label: '⚡ Power', value: 'power' }, { label: '🔥 Conditioning', value: 'conditioning' }, { label: '🌀 Mixed', value: 'mixed' }]} />
          </div>
          <div>
            <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Date</label>
            <Input type="date" required value={formData.date} onChange={e => setFormData({ ...formData, date: e.target.value })} />
          </div>
          <div>
            <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Duration (min)</label>
            <Input type="number" required min="1" value={formData.durationMinutes} onChange={e => setFormData({ ...formData, durationMinutes: parseInt(e.target.value) })} />
          </div>
        </div>

        <div>
          <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Session Focus</label>
          <Input required value={formData.sessionFocus} onChange={e => setFormData({ ...formData, sessionFocus: e.target.value })} placeholder="e.g. Lower Body Strength, Power Clean, Circuits..." />
          <div className="flex flex-wrap gap-1.5 mt-2">
            {FOCUS_PRESETS.map(p => (
              <button key={p} type="button" onClick={() => setFormData({ ...formData, sessionFocus: p })}
                className="px-2 py-1 text-[10px] font-bold bg-secondary/60 text-muted-foreground hover:bg-secondary hover:text-foreground rounded-full transition-colors">{p}</button>
            ))}
          </div>
        </div>

        <div>
          <div className="flex justify-between mb-1">
            <label className="text-xs font-bold text-muted-foreground uppercase">RPE (1–10)</label>
            <span className={`text-sm font-bold ${formData.rpe >= 8 ? "text-red-400" : formData.rpe >= 6 ? "text-orange-400" : "text-yellow-400"}`}>{formData.rpe}/10</span>
          </div>
          <input type="range" min="1" max="10" value={formData.rpe} onChange={e => setFormData({ ...formData, rpe: parseInt(e.target.value) })}
            className={`w-full ${formData.rpe >= 8 ? "accent-red-500" : formData.rpe >= 6 ? "accent-orange-500" : "accent-yellow-500"}`} />
          <div className="flex justify-between text-[10px] text-muted-foreground"><span>Easy</span><span>All out</span></div>
        </div>

        <div>
          <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Exercises (optional)</label>
          <Textarea value={formData.exercises} onChange={e => setFormData({ ...formData, exercises: e.target.value })} placeholder={"Squat: 4×5 @ 120kg\nDeadlift: 3×3 @ 150kg\nRDL: 3×8 @ 80kg"} />
        </div>

        {showConditioning && (
          <div className="space-y-3 border border-red-500/20 rounded-xl p-3 bg-red-500/5">
            <div className="text-xs font-bold text-red-400 uppercase">Conditioning Details</div>
            <div>
              <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Type</label>
              <Select value={formData.conditioningType} onChange={v => setFormData({ ...formData, conditioningType: v })}
                options={[{ label: '— None —', value: '' }, { label: 'Assault Bike', value: 'Assault Bike' }, { label: 'Rowing', value: 'Rowing' }, { label: 'Running', value: 'Running' }, { label: 'Circuits', value: 'Circuits' }, { label: 'Sled', value: 'Sled' }, { label: 'Wrestling Drills', value: 'Wrestling Drills' }, { label: 'Other', value: 'Other' }]} />
            </div>
            <div>
              <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Intervals / Details</label>
              <Textarea value={formData.conditioningDetails} onChange={e => setFormData({ ...formData, conditioningDetails: e.target.value })} placeholder="20s hard / 10s easy × 8" />
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <label className="text-xs font-bold text-muted-foreground uppercase">Conditioning Effort (1–10)</label>
                <span className="text-sm font-bold text-red-400">{formData.conditioningEffort || "—"}</span>
              </div>
              <input type="range" min="1" max="10" value={formData.conditioningEffort || 7}
                onChange={e => setFormData({ ...formData, conditioningEffort: parseInt(e.target.value) })} className="w-full accent-red-500" />
            </div>
          </div>
        )}

        <div>
          <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Felt Strong</label>
          <Textarea value={formData.wentWell} onChange={e => setFormData({ ...formData, wentWell: e.target.value })} placeholder="Hit a PR on squat, grip felt solid..." />
        </div>
        <div>
          <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Needs Work</label>
          <Textarea value={formData.needsWork} onChange={e => setFormData({ ...formData, needsWork: e.target.value })} placeholder="Hip mobility limiting depth, overhead tight..." />
        </div>
        <div>
          <label className="text-xs font-bold text-muted-foreground uppercase mb-1 block">Notes</label>
          <Textarea value={formData.notes} onChange={e => setFormData({ ...formData, notes: e.target.value })} placeholder="Any other observations..." />
        </div>

        <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white" disabled={isPending}>
          {isPending ? "Saving..." : existing ? "Save Changes" : "Log Session"}
        </Button>
      </form>
    </Dialog>
  );
}
