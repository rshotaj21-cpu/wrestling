import { useState } from "react";
import { useGetStats, useGetSessions, useGetCompetitions, useGetSettings, useUpdateSettings } from "@workspace/api-client-react";
import { Activity, Trophy, Swords, ArrowRight, Flame, Clock, Users, Target, Dumbbell, ChevronDown, ChevronUp, Settings, BarChart3, Weight, Network, Heart, CheckCircle2, Circle } from "lucide-react";
import { Link } from "wouter";
import { formatDate } from "@/lib/utils";
import { motion } from "framer-motion";
import { useQueryClient } from "@tanstack/react-query";

const PLACEMENT_META: Record<string, { label: string; color: string; medal: string }> = {
  "1st":     { label: "1st Place", color: "text-yellow-400", medal: "🥇" },
  "2nd":     { label: "2nd Place", color: "text-slate-300",  medal: "🥈" },
  "3rd":     { label: "3rd Place", color: "text-amber-500",  medal: "🥉" },
  "4th-6th": { label: "4th–6th",  color: "text-muted-foreground", medal: "🏅" },
  "7th+":    { label: "7th+",     color: "text-muted-foreground", medal: "🏅" },
};

export default function Dashboard() {
  const { data: stats } = useGetStats();
  const { data: sessions } = useGetSessions();
  const { data: competitions } = useGetCompetitions();
  const { data: settings } = useGetSettings();
  const [showTargetEdit, setShowTargetEdit] = useState(false);
  const [weeklyInput, setWeeklyInput] = useState("");
  const [monthlyGoalInput, setMonthlyGoalInput] = useState("");
  const [goalTypeInput, setGoalTypeInput] = useState<"weekly" | "monthly">("monthly");
  const updateSettings = useUpdateSettings();
  const queryClient = useQueryClient();

  const recentSessions = sessions?.slice(0, 3) || [];
  const upcomingComps = competitions?.filter(c => c.status === 'upcoming').slice(0, 2) || [];
  const completedComps = competitions?.filter(c => c.status === 'completed' && c.placement) || [];

  const weeklyTarget = settings?.weeklySessionsTarget || stats?.weeklySessionsTarget || 3;
  const monthlyGoal = settings?.monthlySessionGoal || 10;
  const goalType = settings?.goalType || "monthly";
  const yearTarget = weeklyTarget * 52;
  const yearDone = stats?.sessionsThisYear || 0;
  const yearProgress = Math.min(100, Math.round((yearDone / yearTarget) * 100));

  const thisMonthSessions = stats?.sessionsThisMonth || 0;
  const thisWeekSessions = stats?.sessionsThisWeek || 0;
  const currentGoalDone = goalType === "monthly" ? thisMonthSessions : thisWeekSessions;
  const currentGoalTotal = goalType === "monthly" ? monthlyGoal : weeklyTarget;
  const goalProgress = Math.min(100, Math.round((currentGoalDone / currentGoalTotal) * 100));
  const goalMet = currentGoalDone >= currentGoalTotal;

  const medalCounts = completedComps.reduce((acc, c) => {
    if (c.placement && PLACEMENT_META[c.placement]) {
      acc[c.placement] = (acc[c.placement] || 0) + 1;
    }
    return acc;
  }, {} as Record<string, number>);

  const handleOpenEdit = () => {
    setWeeklyInput(String(weeklyTarget));
    setMonthlyGoalInput(String(monthlyGoal));
    setGoalTypeInput(goalType as "weekly" | "monthly");
    setShowTargetEdit(!showTargetEdit);
  };

  const handleSaveTargets = () => {
    const w = parseInt(weeklyInput);
    const m = parseInt(monthlyGoalInput);
    if (w > 0 && m > 0) {
      updateSettings.mutate({
        data: { weeklySessionsTarget: w, monthlySessionGoal: m, goalType: goalTypeInput }
      }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
          queryClient.invalidateQueries({ queryKey: ["/api/settings"] });
          setShowTargetEdit(false);
        }
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Hero */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl bg-card border border-border/50"
      >
        <div className="absolute inset-0 z-0">
          <img src={`${import.meta.env.BASE_URL}images/hero-bg.png`} alt="" className="w-full h-full object-cover opacity-40 mix-blend-overlay" />
          <div className="absolute inset-0 bg-gradient-to-t from-card via-card/80 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-card via-card/50 to-transparent" />
        </div>
        <div className="relative z-10 p-6 md:p-10">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-6">
            <div>
              <div className="flex items-center gap-2 text-primary font-bold tracking-wider uppercase text-sm mb-2">
                <Flame className="w-4 h-4" />
                {(stats?.currentStreak || 0) > 0
                  ? `${stats?.currentStreak} week streak 🔥`
                  : "Keep the streak alive"
                }
              </div>
              <h1 className="text-4xl md:text-5xl font-display font-black text-white uppercase italic">
                Grind <span className="text-primary">Harder.</span>
              </h1>
              <p className="text-muted-foreground mt-2 max-w-md">
                {thisMonthSessions} sessions this month · {stats?.totalMatTimeHours || 0}h total mat time.
              </p>
            </div>
          </div>

          {/* Quick Action Buttons */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { href: "/sessions", label: "Log Training", icon: Dumbbell, color: "bg-orange-600 hover:bg-orange-700" },
              { href: "/sparring", label: "Log Sparring", icon: Swords, color: "bg-green-700 hover:bg-green-800" },
              { href: "/strength-conditioning", label: "Log S&C", icon: Weight, color: "bg-blue-700 hover:bg-blue-800" },
              { href: "/competitions", label: "Log Competition", icon: Trophy, color: "bg-yellow-600 hover:bg-yellow-700" },
            ].map(({ href, label, icon: Icon, color }) => (
              <Link key={href} href={href}>
                <div className={`${color} text-white rounded-xl p-3 flex items-center gap-2 text-xs font-bold cursor-pointer transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5 active:translate-y-0`}>
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="leading-tight">{label}</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </motion.div>

      {/* Monthly/Weekly Goal Progress */}
      <div className="bg-card border border-border/50 rounded-2xl p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className={`p-1.5 rounded-lg ${goalMet ? "bg-emerald-500/10" : "bg-primary/10"}`}>
              {goalMet ? <CheckCircle2 className="w-5 h-5 text-emerald-400" /> : <Target className="w-5 h-5 text-primary" />}
            </div>
            <div>
              <span className="font-bold">{goalType === "monthly" ? "Monthly" : "Weekly"} Goal</span>
              {goalMet && <span className="ml-2 text-xs font-bold text-emerald-400 bg-emerald-400/10 px-2 py-0.5 rounded-full">✓ Hit it!</span>}
            </div>
          </div>
          <button
            onClick={handleOpenEdit}
            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors px-2 py-1 rounded-lg hover:bg-white/5"
          >
            <Settings className="w-3 h-3" />
            {showTargetEdit ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>
        </div>

        {showTargetEdit && (
          <div className="mb-4 p-3 bg-secondary/30 rounded-xl space-y-3">
            <div className="flex gap-3 items-center">
              <span className="text-xs text-muted-foreground whitespace-nowrap w-28">Goal type:</span>
              <div className="flex gap-2">
                {(["weekly", "monthly"] as const).map(t => (
                  <button key={t} onClick={() => setGoalTypeInput(t)}
                    className={`px-3 py-1 rounded-full text-xs font-bold capitalize transition-all ${goalTypeInput === t ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}>
                    {t}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex gap-3 items-center">
              <span className="text-xs text-muted-foreground whitespace-nowrap w-28">
                {goalTypeInput === "monthly" ? "Monthly goal:" : "Weekly target:"}
              </span>
              <input type="number" min="1" max="60"
                value={goalTypeInput === "monthly" ? monthlyGoalInput : weeklyInput}
                onChange={e => goalTypeInput === "monthly" ? setMonthlyGoalInput(e.target.value) : setWeeklyInput(e.target.value)}
                className="w-16 bg-background border border-border rounded-lg px-2 py-1 text-sm font-bold text-center"
              />
              <span className="text-xs text-muted-foreground">sessions</span>
            </div>
            <div className="flex gap-3 items-center">
              <span className="text-xs text-muted-foreground whitespace-nowrap w-28">Weekly target:</span>
              <input type="number" min="1" max="14"
                value={weeklyInput}
                onChange={e => setWeeklyInput(e.target.value)}
                className="w-16 bg-background border border-border rounded-lg px-2 py-1 text-sm font-bold text-center"
              />
              <span className="text-xs text-muted-foreground">sessions/week</span>
            </div>
            <button onClick={handleSaveTargets} className="w-full py-1.5 bg-primary text-primary-foreground text-sm font-bold rounded-lg hover:bg-primary/90">
              Save Goals
            </button>
          </div>
        )}

        <div className="flex items-end justify-between mb-2">
          <div>
            <span className={`text-5xl font-display font-black ${goalMet ? "text-emerald-400" : "text-primary"}`}>{currentGoalDone}</span>
            <span className="text-xl font-bold text-muted-foreground">/{currentGoalTotal}</span>
          </div>
          <span className={`text-sm font-bold ${goalMet ? "text-emerald-400" : "text-muted-foreground"}`}>{goalProgress}%</span>
        </div>
        <div className="w-full h-4 bg-secondary/50 rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${goalProgress}%` }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className={`h-full rounded-full ${goalMet ? "bg-emerald-400" : "bg-primary"}`}
          />
        </div>
        <p className="text-xs text-muted-foreground mt-2">
          {goalType === "monthly"
            ? `${currentGoalDone} of ${currentGoalTotal} sessions this month`
            : `${currentGoalDone} of ${currentGoalTotal} sessions this week`
          }
          {goalMet && " — Goal smashed! 🔥"}
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard title="Sessions (YTD)" value={yearDone} icon={Activity} color="text-primary" bg="bg-primary/10" />
        <StatCard title="Sparring Rounds" value={stats?.totalSparringRounds || 0} icon={Swords} color="text-green-400" bg="bg-green-400/10" />
        <StatCard title="Mat Time" value={`${stats?.totalMatTimeHours || 0}h`} icon={Clock} color="text-blue-400" bg="bg-blue-400/10" />
        <StatCard title="1-2-1 Sessions" value={stats?.oneOnOneCount || 0} icon={Users} color="text-purple-400" bg="bg-purple-400/10" />
      </div>

      {/* Annual Session Tracker */}
      <div className="bg-card border border-border/50 rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-4">
          <Target className="w-5 h-5 text-primary" />
          <span className="font-bold">Annual Session Target</span>
        </div>
        <div className="flex items-end justify-between mb-2">
          <div>
            <span className="text-4xl font-display font-black text-primary">{yearDone}</span>
            <span className="text-xl font-bold text-muted-foreground">/{yearTarget}</span>
          </div>
          <span className="text-sm font-bold text-muted-foreground">{yearProgress}%</span>
        </div>
        <div className="w-full h-3 bg-secondary/50 rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${yearProgress}%` }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="h-full bg-primary rounded-full"
          />
        </div>
        <p className="text-xs text-muted-foreground mt-2">{weeklyTarget} sessions/week = {yearTarget} target</p>
      </div>

      {/* Competition Record */}
      {(stats?.totalCompetitions || 0) > 0 && (
        <div className="bg-card border border-border/50 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-yellow-400" />
              <span className="font-bold">Competition Record</span>
            </div>
            <Link href="/competitions">
              <span className="text-xs text-primary hover:underline cursor-pointer">View All</span>
            </Link>
          </div>
          <div className="grid grid-cols-3 gap-3 mb-4">
            <div className="text-center p-3 rounded-xl bg-green-400/10 border border-green-400/20">
              <div className="text-2xl font-display font-black text-green-400">{stats?.totalWins || 0}</div>
              <div className="text-[10px] font-bold uppercase text-green-400/80">Wins</div>
            </div>
            <div className="text-center p-3 rounded-xl bg-red-400/10 border border-red-400/20">
              <div className="text-2xl font-display font-black text-red-400">{stats?.totalLosses || 0}</div>
              <div className="text-[10px] font-bold uppercase text-red-400/80">Losses</div>
            </div>
            <div className="text-center p-3 rounded-xl bg-primary/10 border border-primary/20">
              <div className="text-2xl font-display font-black text-primary">{stats?.totalCompetitionMatches || (stats?.totalWins || 0) + (stats?.totalLosses || 0)}</div>
              <div className="text-[10px] font-bold uppercase text-primary/80">Matches</div>
            </div>
          </div>
          {Object.keys(medalCounts).length > 0 && (
            <div className="border-t border-border/30 pt-4">
              <p className="text-xs font-bold uppercase text-muted-foreground mb-3">Career Placements</p>
              <div className="flex flex-wrap gap-2">
                {Object.entries(medalCounts).map(([place, count]) => {
                  const meta = PLACEMENT_META[place];
                  return meta ? (
                    <div key={place} className="flex items-center gap-2 px-3 py-2 rounded-xl bg-secondary/50 border border-border/50">
                      <span className="text-xl">{meta.medal}</span>
                      <div>
                        <div className={`text-sm font-bold ${meta.color}`}>{meta.label}</div>
                        <div className="text-xs text-muted-foreground">×{count}</div>
                      </div>
                    </div>
                  ) : null;
                })}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Recent Sessions */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-display font-bold">Recent Training</h2>
            <Link href="/sessions"><span className="text-sm text-primary hover:underline cursor-pointer">View All</span></Link>
          </div>
          {recentSessions.length === 0 ? (
            <div className="bg-card border border-border/50 rounded-2xl p-6 text-center text-muted-foreground text-sm">No sessions yet. Get on the mat!</div>
          ) : (
            <div className="space-y-2">
              {recentSessions.map(session => (
                <div key={session.id} className="bg-card border-l-4 border-l-blue-500 border border-border/50 rounded-xl p-4 flex items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-sm truncate">{session.title}</h3>
                    <p className="text-xs text-muted-foreground">{formatDate(session.date)} · {session.durationMinutes}min</p>
                  </div>
                  <div className="text-sm font-black text-yellow-400 shrink-0">{session.rating}/10</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming Comps */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-display font-bold">Next Up</h2>
            <Link href="/competitions"><span className="text-sm text-primary hover:underline cursor-pointer">View All</span></Link>
          </div>
          {upcomingComps.length === 0 ? (
            <div className="bg-card border border-border/50 rounded-2xl p-6 text-center text-muted-foreground text-sm">No upcoming competitions.</div>
          ) : (
            <div className="space-y-2">
              {upcomingComps.map(comp => {
                const daysUntil = Math.ceil((new Date(comp.date).getTime() - Date.now()) / 86400000);
                return (
                  <div key={comp.id} className="bg-card border border-primary/20 rounded-xl p-4 flex items-center gap-3">
                    <div className="text-center shrink-0 w-12">
                      <div className="text-2xl font-display font-black text-primary leading-none">{daysUntil}</div>
                      <div className="text-[9px] font-bold uppercase text-primary/70">days</div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-sm truncate">{comp.name}</h3>
                      <p className="text-xs text-muted-foreground">{formatDate(comp.date)}{comp.weightClassKg ? ` · ${comp.weightClassKg}kg` : ''}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Quick nav row */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { href: "/stats", icon: BarChart3, label: "Performance Stats", color: "text-primary bg-primary/10" },
          { href: "/game-tree", icon: Network, label: "Game Tree", color: "text-purple-400 bg-purple-500/10" },
          { href: "/goals", icon: Heart, label: "Goals & Gratitude", color: "text-rose-400 bg-rose-500/10" },
        ].map(({ href, icon: Icon, label, color }) => (
          <Link key={href} href={href}>
            <div className="bg-card border border-border/50 rounded-2xl p-4 flex flex-col items-center gap-2 hover:border-white/10 transition-colors cursor-pointer group text-center">
              <div className={`p-2 rounded-xl ${color.split(' ')[1]}`}>
                <Icon className={`w-5 h-5 ${color.split(' ')[0]}`} />
              </div>
              <div className="text-xs font-bold text-muted-foreground group-hover:text-foreground transition-colors leading-tight">{label}</div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, color, bg }: any) {
  return (
    <div className="bg-card border border-border/50 rounded-2xl p-4 flex flex-col justify-between hover:bg-white/[0.02] transition-colors">
      <div className="flex justify-between items-center mb-3">
        <span className="text-xs font-medium text-muted-foreground">{title}</span>
        <div className={`p-1.5 rounded-lg ${bg} ${color}`}><Icon className="w-4 h-4" /></div>
      </div>
      <div className="text-3xl font-display font-bold">{value}</div>
    </div>
  );
}
