import { useState } from "react";
import {
  useGetStats, useGetTechniques, useGetSessions, useGetSparringSessions, useGetStrengthConditioningSessions,
} from "@workspace/api-client-react";
import {
  Activity, Trophy, Swords, Target, TrendingUp, TrendingDown, Flame,
  Medal, BarChart3, Users, ChevronLeft, ChevronRight, Calendar,
} from "lucide-react";
import { motion } from "framer-motion";

/* ─── Date helpers ───────────────────────────────────────────────────────── */

const MONTH_NAMES = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const MONTH_SHORT = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

function getMondayOfWeek(d: Date): Date {
  const date = new Date(d);
  const day  = date.getDay();
  date.setDate(date.getDate() + (day === 0 ? -6 : 1 - day));
  date.setHours(0, 0, 0, 0);
  return date;
}

function addDays(d: Date, n: number): Date {
  const date = new Date(d);
  date.setDate(date.getDate() + n);
  return date;
}

function toDateStr(d: Date): string {
  return d.toISOString().split("T")[0];
}

/** Returns all ISO weeks that overlap the given month */
function getWeeksInMonth(year: number, month: number): { start: Date; end: Date; label: string }[] {
  const firstDay = new Date(year, month, 1);
  const lastDay  = new Date(year, month + 1, 0);
  const weeks: { start: Date; end: Date; label: string }[] = [];

  let weekStart = getMondayOfWeek(firstDay);
  let i = 1;
  while (weekStart <= lastDay) {
    const weekEnd = addDays(weekStart, 6);
    const clampedStart = weekStart < firstDay ? firstDay : weekStart;
    const clampedEnd   = weekEnd   > lastDay  ? lastDay  : weekEnd;
    weeks.push({
      start: clampedStart,
      end:   clampedEnd,
      label: `${clampedStart.getDate()} – ${clampedEnd.getDate()} ${MONTH_SHORT[month]}`,
    });
    weekStart = addDays(weekStart, 7);
    i++;
  }
  return weeks;
}

function dateInRange(dateStr: string, start: Date, end: Date): boolean {
  const d = new Date(dateStr);
  d.setHours(0, 0, 0, 0);
  return d >= start && d <= end;
}

/* ─── Main page ──────────────────────────────────────────────────────────── */

export default function Stats() {
  const { data: stats }      = useGetStats();
  const { data: techniques } = useGetTechniques();
  const { data: sessions }   = useGetSessions();
  const { data: sparring }   = useGetSparringSessions();
  const { data: sc }         = useGetStrengthConditioningSessions();

  const rankedTechs = [...(techniques || [])]
    .filter(t => t.successRate !== null)
    .sort((a, b) => (b.successRate || 0) - (a.successRate || 0));

  const topMove         = rankedTechs[0];
  const worstMove       = rankedTechs[rankedTechs.length - 1];
  const mostAttempted   = [...(techniques || [])].sort((a, b) => (b.repsInSparring || 0) - (a.repsInSparring || 0))[0];

  const winRate = (stats?.totalCompetitionMatches || 0) > 0
    ? Math.round(((stats?.totalWins || 0) / (stats?.totalCompetitionMatches || 1)) * 100)
    : null;

  const monthlyData = (() => {
    if (!sessions) return [];
    const counts: Record<string, number> = {};
    for (const s of sessions) {
      const key = s.date.substring(0, 7);
      counts[key] = (counts[key] || 0) + 1;
    }
    const now = new Date();
    const result = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      result.push({ key, month: d.toLocaleString('default', { month: 'short' }), count: counts[key] || 0 });
    }
    return result;
  })();

  const maxMonthly = Math.max(...monthlyData.map(m => m.count), 1);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-display font-black uppercase italic flex items-center gap-2">
          <BarChart3 className="w-8 h-8 text-primary" /> Stats
        </h1>
        <p className="text-muted-foreground text-sm">Your long-term performance at a glance.</p>
      </div>

      {(stats?.currentStreak || 0) > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-r from-primary/20 via-primary/10 to-transparent border border-primary/30 rounded-2xl p-5 flex items-center gap-5"
        >
          <div className="text-5xl font-display font-black text-primary">{stats?.currentStreak}</div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Flame className="w-5 h-5 text-primary" />
              <span className="font-bold text-foreground text-lg">Week Streak 🔥</span>
            </div>
            <p className="text-muted-foreground text-sm">You've trained every week for {stats?.currentStreak} week{stats?.currentStreak !== 1 ? 's' : ''} straight. Keep it alive.</p>
          </div>
        </motion.div>
      )}

      {/* ─── TRAINING ─── */}
      <Section title="Training" icon={Activity} color="text-primary">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <BigStat label="Total Sessions" value={stats?.totalSessions || 0} color="text-primary" />
          <BigStat label="Mat Time" value={`${stats?.totalMatTimeHours || 0}h`} color="text-blue-400" />
          <BigStat label="Avg Session" value={stats?.avgSessionLengthMinutes ? `${stats.avgSessionLengthMinutes}m` : "—"} color="text-cyan-400" />
          <BigStat label="Sparring Rounds" value={stats?.totalSparringRounds || 0} color="text-green-400" />
        </div>

        {/* Monthly session heatmap */}
        <div className="bg-card border border-border/50 rounded-2xl p-5 mt-3">
          <h3 className="text-sm font-bold uppercase text-muted-foreground mb-4">Sessions per Month (Last 12 Months)</h3>
          <div className="flex items-end gap-1.5 h-20">
            {monthlyData.map((m, i) => {
              const heightPct = m.count === 0 ? 4 : Math.max(8, Math.round((m.count / maxMonthly) * 100));
              const color = m.count === 0 ? "bg-secondary/30" : m.count >= maxMonthly * 0.7 ? "bg-primary" : m.count >= maxMonthly * 0.4 ? "bg-primary/60" : "bg-primary/30";
              return (
                <div key={m.key} className="flex-1 flex flex-col items-center gap-1">
                  <div className="w-full flex flex-col justify-end" style={{ height: "64px" }}>
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: `${heightPct}%` }}
                      transition={{ duration: 0.5, delay: i * 0.03 }}
                      className={`w-full rounded-sm ${color}`}
                      title={`${m.month}: ${m.count} sessions`}
                    />
                  </div>
                  <span className="text-[9px] font-bold text-muted-foreground">{m.month}</span>
                  {m.count > 0 && <span className="text-[9px] font-black text-primary">{m.count}</span>}
                </div>
              );
            })}
          </div>
        </div>

        {stats?.weeklySessionsTarget && (
          <div className="bg-card border border-border/50 rounded-2xl p-4 mt-3">
            <div className="flex justify-between mb-2">
              <span className="text-sm font-bold">Annual Session Goal</span>
              <span className="text-sm font-bold text-primary">{stats?.sessionsThisYear || 0} / {(stats?.weeklySessionsTarget || 3) * 52}</span>
            </div>
            <div className="h-3 bg-secondary/50 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(100, Math.round(((stats?.sessionsThisYear || 0) / ((stats?.weeklySessionsTarget || 3) * 52)) * 100))}%` }}
                className="h-full bg-primary rounded-full"
              />
            </div>
          </div>
        )}

        {(stats?.oneOnOneCount || 0) > 0 && (
          <div className="flex items-center gap-4 bg-purple-400/10 border border-purple-400/20 rounded-2xl p-4 mt-3">
            <Users className="w-8 h-8 text-purple-400 shrink-0" />
            <div>
              <div className="text-2xl font-display font-black text-purple-400">{stats?.oneOnOneCount}</div>
              <div className="text-xs font-bold uppercase text-purple-400/70">Private Coaching Sessions</div>
            </div>
          </div>
        )}
      </Section>

      {/* ─── MONTHLY VOLUME ─── */}
      <Section title="Monthly Volume" icon={Calendar} color="text-blue-400">
        <MonthlyVolumeTracker sessions={sessions || []} sparring={sparring || []} sc={sc || []} />
      </Section>

      {/* ─── COMPETITION ─── */}
      <Section title="Competition" icon={Trophy} color="text-yellow-400">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <BigStat label="Events Entered" value={stats?.totalCompetitions || 0} color="text-yellow-400" />
          <BigStat label="Matches Wrestled" value={stats?.totalCompetitionMatches || (stats?.totalWins || 0) + (stats?.totalLosses || 0)} color="text-primary" />
          <BigStat label="Total Wins" value={stats?.totalWins || 0} color="text-green-400" />
          <BigStat label="Total Losses" value={stats?.totalLosses || 0} color="text-red-400" />
        </div>

        {winRate !== null && (
          <div className="bg-card border border-border/50 rounded-2xl p-4 mt-3">
            <div className="flex justify-between mb-2">
              <span className="text-sm font-bold flex items-center gap-2"><TrendingUp className="w-4 h-4 text-green-400" /> Win Rate</span>
              <span className={`text-xl font-display font-black ${winRate >= 60 ? "text-green-400" : winRate >= 40 ? "text-yellow-400" : "text-orange-400"}`}>{winRate}%</span>
            </div>
            <div className="h-3 bg-red-400/20 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${winRate}%` }}
                className="h-full bg-green-400 rounded-full"
              />
            </div>
            <div className="flex justify-between text-xs text-muted-foreground mt-1">
              <span>{stats?.totalWins || 0} W</span>
              <span>{stats?.totalLosses || 0} L</span>
            </div>
          </div>
        )}
      </Section>

      {/* ─── TECHNIQUES ─── */}
      <Section title="Technique Analytics" icon={Swords} color="text-accent">
        {techniques && techniques.length > 0 ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
              {topMove && (
                <div className="bg-green-400/10 border border-green-400/20 rounded-2xl p-4">
                  <div className="flex items-center gap-1 mb-2 text-green-400 text-xs font-bold uppercase">
                    <TrendingUp className="w-3.5 h-3.5" /> Best Success Rate
                  </div>
                  <div className="font-bold">{topMove.name}</div>
                  <div className="text-3xl font-display font-black text-green-400">{topMove.successRate}%</div>
                </div>
              )}
              {mostAttempted && (
                <div className="bg-primary/10 border border-primary/20 rounded-2xl p-4">
                  <div className="flex items-center gap-1 mb-2 text-primary text-xs font-bold uppercase">
                    <Target className="w-3.5 h-3.5" /> Most Attempted
                  </div>
                  <div className="font-bold">{mostAttempted.name}</div>
                  <div className="text-3xl font-display font-black text-primary">{mostAttempted.repsInSparring}</div>
                  <div className="text-xs text-muted-foreground">live reps</div>
                </div>
              )}
              {worstMove && worstMove.id !== topMove?.id && (
                <div className="bg-orange-400/10 border border-orange-400/20 rounded-2xl p-4">
                  <div className="flex items-center gap-1 mb-2 text-orange-400 text-xs font-bold uppercase">
                    <TrendingDown className="w-3.5 h-3.5" /> Lowest Success Rate
                  </div>
                  <div className="font-bold">{worstMove.name}</div>
                  <div className="text-3xl font-display font-black text-orange-400">{worstMove.successRate}%</div>
                </div>
              )}
            </div>

            {rankedTechs.length > 0 && (
              <div className="bg-card border border-border/50 rounded-2xl p-4">
                <h3 className="text-sm font-bold uppercase text-muted-foreground mb-3 flex items-center gap-2"><Medal className="w-4 h-4" /> Shot Success Leaderboard</h3>
                <div className="space-y-3">
                  {rankedTechs.map((tech, i) => (
                    <div key={tech.id} className="flex items-center gap-3">
                      <span className="text-lg w-7 text-center shrink-0">{i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : <span className="text-sm font-bold text-muted-foreground">#{i+1}</span>}</span>
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between text-xs mb-1">
                          <span className="font-bold truncate">{tech.name}</span>
                          <span className="font-bold text-foreground shrink-0 ml-2">{tech.successRate}%</span>
                        </div>
                        <div className="h-2 bg-secondary/50 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${(tech.successRate || 0) >= 60 ? "bg-green-400" : (tech.successRate || 0) >= 35 ? "bg-yellow-400" : "bg-orange-400"}`}
                            style={{ width: `${tech.successRate}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-8 text-muted-foreground bg-card/50 rounded-2xl border border-dashed border-border/50">
            <Swords className="w-10 h-10 mx-auto mb-3 opacity-20" />
            <p>Add techniques with success rates to see analytics here.</p>
          </div>
        )}
      </Section>
    </div>
  );
}

/* ─── Monthly Volume Tracker ─────────────────────────────────────────────── */

function MonthlyVolumeTracker({
  sessions, sparring, sc,
}: {
  sessions: any[];
  sparring: any[];
  sc: any[];
}) {
  const [viewDate, setViewDate] = useState(() => new Date());

  const year  = viewDate.getFullYear();
  const month = viewDate.getMonth();

  const prevMonth = () => setViewDate(d => new Date(d.getFullYear(), d.getMonth() - 1, 1));
  const nextMonth = () => setViewDate(d => new Date(d.getFullYear(), d.getMonth() + 1, 1));

  const isCurrentMonth = year === new Date().getFullYear() && month === new Date().getMonth();

  const weeks = getWeeksInMonth(year, month);

  // Monthly totals
  const monthSessions = sessions.filter(s => {
    const d = new Date(s.date);
    return d.getFullYear() === year && d.getMonth() === month;
  });
  const monthSparring = sparring.filter(s => {
    const d = new Date(s.date);
    return d.getFullYear() === year && d.getMonth() === month;
  });
  const monthSC = sc.filter(s => {
    const d = new Date(s.date);
    return d.getFullYear() === year && d.getMonth() === month;
  });

  const totalSessions = monthSessions.length;
  const totalMatMin   = monthSessions.reduce((sum, s) => sum + (s.durationMinutes || 0), 0);
  const totalRounds   = monthSparring.reduce((sum, s) => sum + (s.rounds || 0), 0);
  const totalSCCount  = monthSC.length;

  // Max values for bar scaling
  const maxWeekSessions = Math.max(...weeks.map(w => sessions.filter(s => dateInRange(s.date, w.start, w.end)).length), 1);
  const maxWeekMatMin   = Math.max(...weeks.map(w => sessions.filter(s => dateInRange(s.date, w.start, w.end)).reduce((sum, s) => sum + s.durationMinutes, 0)), 1);
  const maxWeekRounds   = Math.max(...weeks.map(w => sparring.filter(s => dateInRange(s.date, w.start, w.end)).reduce((sum, s) => sum + s.rounds, 0)), 1);
  const maxWeekSC       = Math.max(...weeks.map(w => sc.filter(s => dateInRange(s.date, w.start, w.end)).length), 1);

  const hasData = totalSessions > 0 || totalRounds > 0 || totalSCCount > 0;

  return (
    <div className="bg-card border border-border/50 rounded-2xl overflow-hidden">
      {/* Month nav */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-border/30">
        <button onClick={prevMonth} className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-white/5 rounded-lg transition-colors">
          <ChevronLeft className="w-4 h-4" />
        </button>
        <div className="text-center">
          <h3 className="font-display font-bold text-base">{MONTH_NAMES[month]} {year}</h3>
          {hasData && (
            <p className="text-[10px] text-muted-foreground mt-0.5">
              {totalSessions} sessions · {Math.round(totalMatMin / 60 * 10) / 10}h mat time
            </p>
          )}
        </div>
        <button
          onClick={nextMonth}
          className={`p-1.5 text-muted-foreground hover:text-foreground hover:bg-white/5 rounded-lg transition-colors ${isCurrentMonth ? "opacity-30 cursor-not-allowed" : ""}`}
          disabled={isCurrentMonth}
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {!hasData ? (
        <div className="text-center py-10 text-muted-foreground">
          <Calendar className="w-10 h-10 mx-auto mb-3 opacity-20" />
          <p className="text-sm">No training data for {MONTH_SHORT[month]} {year}.</p>
        </div>
      ) : (
        <>
          {/* Column headers */}
          <div className="grid grid-cols-[auto_1fr_1fr_1fr_1fr] gap-0 px-4 py-2 border-b border-border/20 bg-secondary/20">
            <div className="w-24 text-[9px] font-black uppercase text-muted-foreground/60">Week</div>
            <div className="text-[9px] font-black uppercase text-primary/70 text-center">Sessions</div>
            <div className="text-[9px] font-black uppercase text-blue-400/70 text-center">Mat Time</div>
            <div className="text-[9px] font-black uppercase text-green-400/70 text-center">Sparring</div>
            <div className="text-[9px] font-black uppercase text-yellow-400/70 text-center">S&C</div>
          </div>

          {/* Week rows */}
          <div className="divide-y divide-border/20">
            {weeks.map((week, i) => {
              const weekSessions = sessions.filter(s => dateInRange(s.date, week.start, week.end));
              const weekMatMin   = weekSessions.reduce((sum, s) => sum + s.durationMinutes, 0);
              const weekSparring = sparring.filter(s => dateInRange(s.date, week.start, week.end));
              const weekRounds   = weekSparring.reduce((sum, s) => sum + s.rounds, 0);
              const weekSC       = sc.filter(s => dateInRange(s.date, week.start, week.end));

              const sessionPct = Math.round((weekSessions.length / maxWeekSessions) * 100);
              const matPct     = Math.round((weekMatMin / maxWeekMatMin) * 100);
              const roundPct   = Math.round((weekRounds  / maxWeekRounds) * 100);
              const scPct      = Math.round((weekSC.length / maxWeekSC) * 100);

              const isEmpty = weekSessions.length === 0 && weekRounds === 0 && weekSC.length === 0;

              return (
                <div key={i} className={`grid grid-cols-[auto_1fr_1fr_1fr_1fr] gap-0 px-4 py-3 items-center ${isEmpty ? "opacity-40" : ""}`}>
                  {/* Week label */}
                  <div className="w-24 shrink-0">
                    <div className="text-[10px] font-bold text-muted-foreground leading-tight">{week.label}</div>
                  </div>

                  {/* Sessions */}
                  <VolumeCell value={weekSessions.length} unit="" pct={sessionPct} color="bg-primary" textColor="text-primary" />

                  {/* Mat Time */}
                  <VolumeCell value={weekMatMin >= 60 ? `${Math.round(weekMatMin / 60 * 10) / 10}h` : weekMatMin > 0 ? `${weekMatMin}m` : "—"} unit="" pct={matPct} color="bg-blue-400" textColor="text-blue-400" />

                  {/* Sparring rounds */}
                  <VolumeCell value={weekRounds > 0 ? weekRounds : "—"} unit="" pct={roundPct} color="bg-green-400" textColor="text-green-400" />

                  {/* S&C sessions */}
                  <VolumeCell value={weekSC.length > 0 ? weekSC.length : "—"} unit="" pct={scPct} color="bg-yellow-400" textColor="text-yellow-400" />
                </div>
              );
            })}
          </div>

          {/* Monthly totals row */}
          <div className="grid grid-cols-[auto_1fr_1fr_1fr_1fr] gap-0 px-4 py-3 border-t border-border/50 bg-secondary/20">
            <div className="w-24 shrink-0">
              <div className="text-[10px] font-black uppercase text-foreground">Total</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-display font-black text-primary leading-none">{totalSessions}</div>
              <div className="text-[8px] text-muted-foreground uppercase font-bold mt-0.5">sessions</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-display font-black text-blue-400 leading-none">
                {totalMatMin >= 60 ? `${Math.round(totalMatMin / 60 * 10) / 10}h` : `${totalMatMin}m`}
              </div>
              <div className="text-[8px] text-muted-foreground uppercase font-bold mt-0.5">mat time</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-display font-black text-green-400 leading-none">{totalRounds}</div>
              <div className="text-[8px] text-muted-foreground uppercase font-bold mt-0.5">rounds</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-display font-black text-yellow-400 leading-none">{totalSCCount}</div>
              <div className="text-[8px] text-muted-foreground uppercase font-bold mt-0.5">S&C</div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function VolumeCell({ value, pct, color, textColor }: { value: any; unit: string; pct: number; color: string; textColor: string }) {
  return (
    <div className="flex flex-col items-center gap-1.5 px-1">
      <span className={`text-sm font-display font-black leading-none ${value === "—" ? "text-muted-foreground/30" : textColor}`}>{value}</span>
      {pct > 0 && value !== "—" ? (
        <div className="w-full h-1.5 bg-secondary/40 rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className={`h-full rounded-full ${color}`}
          />
        </div>
      ) : (
        <div className="w-full h-1.5 bg-secondary/20 rounded-full" />
      )}
    </div>
  );
}

/* ─── Shared components ──────────────────────────────────────────────────── */

function Section({ title, icon: Icon, color, children }: { title: string; icon: any; color: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className={`text-xl font-display font-bold flex items-center gap-2 mb-4 ${color}`}>
        <Icon className="w-5 h-5" /> {title}
      </h2>
      {children}
    </div>
  );
}

function BigStat({ label, value, color }: { label: string; value: any; color: string }) {
  return (
    <div className="bg-card border border-border/50 rounded-2xl p-4 text-center hover:bg-white/[0.02] transition-colors">
      <div className={`text-3xl font-display font-black ${color}`}>{value}</div>
      <div className="text-xs font-bold uppercase text-muted-foreground mt-1">{label}</div>
    </div>
  );
}
