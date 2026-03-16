import { useState } from "react";
import { useGetSessions, useGetSparringSessions, useGetCompetitions, useGetOneOnOneSessions } from "@workspace/api-client-react";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isToday, isSameDay, subMonths, addMonths } from "date-fns";
import { ChevronLeft, ChevronRight, Dumbbell, Swords, Trophy, Users, Filter } from "lucide-react";

type FilterType = "all" | "training" | "sparring" | "competition" | "one_on_one";

const FILTER_OPTIONS: { value: FilterType; label: string; color: string; dotColor: string; icon: any }[] = [
  { value: "all", label: "All", color: "text-foreground", dotColor: "bg-primary", icon: Filter },
  { value: "training", label: "Training", color: "text-primary", dotColor: "bg-primary", icon: Dumbbell },
  { value: "sparring", label: "Sparring", color: "text-accent", dotColor: "bg-accent", icon: Swords },
  { value: "competition", label: "Competitions", color: "text-yellow-400", dotColor: "bg-yellow-400", icon: Trophy },
  { value: "one_on_one", label: "1-2-1 Sessions", color: "text-purple-400", dotColor: "bg-purple-400", icon: Users },
];

export default function CalendarView() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [activeFilter, setActiveFilter] = useState<FilterType>("all");

  const { data: sessions } = useGetSessions({ month: currentDate.getMonth() + 1, year: currentDate.getFullYear() });
  const { data: sparringSessions } = useGetSparringSessions();
  const { data: competitions } = useGetCompetitions();
  const { data: oneOnOnes } = useGetOneOnOneSessions();

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(monthStart);
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });
  const startDayOfWeek = monthStart.getDay();
  const blanks = Array(startDayOfWeek).fill(null);

  const nextMonth = () => setCurrentDate(addMonths(currentDate, 1));
  const prevMonth = () => setCurrentDate(subMonths(currentDate, 1));

  const getEventsForDay = (day: Date) => {
    const monthYear = format(day, "yyyy-MM");
    const events: { type: FilterType; label: string }[] = [];

    if (activeFilter === "all" || activeFilter === "training") {
      sessions?.filter(s => isSameDay(new Date(s.date + "T00:00:00"), day))
        .forEach(s => events.push({ type: "training", label: s.title }));
    }
    if (activeFilter === "all" || activeFilter === "sparring") {
      sparringSessions?.filter(s => isSameDay(new Date(s.date + "T00:00:00"), day))
        .forEach(s => events.push({ type: "sparring", label: `${s.rounds} rounds` }));
    }
    if (activeFilter === "all" || activeFilter === "competition") {
      competitions?.filter(c => isSameDay(new Date(c.date + "T00:00:00"), day))
        .forEach(c => events.push({ type: "competition", label: c.name }));
    }
    if (activeFilter === "all" || activeFilter === "one_on_one") {
      oneOnOnes?.filter(o => isSameDay(new Date(o.date + "T00:00:00"), day))
        .forEach(o => events.push({ type: "one_on_one", label: `1-2-1 w/ ${o.coachName}` }));
    }
    return events;
  };

  const getDotColor = (type: FilterType) => {
    return FILTER_OPTIONS.find(f => f.value === type)?.dotColor || "bg-primary";
  };

  // Monthly summary
  const monthTraining = sessions?.length || 0;
  const monthSparring = sparringSessions?.filter(s => s.date.startsWith(format(currentDate, "yyyy-MM"))).length || 0;
  const monthComps = competitions?.filter(c => c.date.startsWith(format(currentDate, "yyyy-MM"))).length || 0;
  const monthOOO = oneOnOnes?.filter(o => o.date.startsWith(format(currentDate, "yyyy-MM"))).length || 0;

  // Weekly counts
  const weeklyData = [0, 1, 2, 3, 4, 5].map(week => {
    const weekStart = new Date(monthStart);
    weekStart.setDate(1 + week * 7 - monthStart.getDay());
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);
    const count = daysInMonth.filter(d => d >= weekStart && d <= weekEnd).reduce((sum, day) => sum + getEventsForDay(day).length, 0);
    return count;
  }).filter((_, i) => i < Math.ceil((daysInMonth.length + startDayOfWeek) / 7));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-black uppercase italic">Calendar</h1>
          <p className="text-muted-foreground text-sm">Your training history at a glance.</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={prevMonth} className="p-2 bg-card border border-border/50 rounded-xl hover:bg-white/5 transition-colors">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <span className="font-display font-bold text-lg min-w-[130px] text-center">
            {format(currentDate, 'MMMM yyyy')}
          </span>
          <button onClick={nextMonth} className="p-2 bg-card border border-border/50 rounded-xl hover:bg-white/5 transition-colors">
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex gap-2 flex-wrap">
        {FILTER_OPTIONS.map(opt => {
          const Icon = opt.icon;
          const isActive = activeFilter === opt.value;
          return (
            <button
              key={opt.value}
              onClick={() => setActiveFilter(opt.value)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-bold border transition-all ${
                isActive
                  ? 'bg-primary text-primary-foreground border-primary shadow-lg shadow-primary/20'
                  : 'bg-card border-border/50 text-muted-foreground hover:border-primary/40 hover:text-foreground'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* Calendar Grid */}
      <div className="bg-card border border-border/50 rounded-3xl p-4 md:p-6">
        <div className="grid grid-cols-7 mb-2">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
            <div key={d} className="text-center text-[11px] font-bold text-muted-foreground uppercase py-2">{d}</div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {blanks.map((_, i) => <div key={`b-${i}`} className="aspect-square rounded-xl bg-secondary/5" />)}

          {daysInMonth.map(day => {
            const events = getEventsForDay(day);
            const hasEvents = events.length > 0;
            const isTodayDate = isToday(day);
            const uniqueTypes = [...new Set(events.map(e => e.type))];

            return (
              <div
                key={day.toString()}
                title={events.map(e => e.label).join(', ')}
                className={`
                  aspect-square rounded-xl flex flex-col items-center justify-between p-1 border transition-all cursor-default
                  ${isTodayDate ? 'border-primary ring-2 ring-primary/40 bg-primary/5' : hasEvents ? 'border-border/40 bg-secondary/20 hover:border-primary/40' : 'border-transparent bg-secondary/10'}
                `}
              >
                <span className={`text-xs font-bold self-start ml-0.5 ${isTodayDate ? 'text-primary' : hasEvents ? 'text-foreground' : 'text-muted-foreground'}`}>
                  {format(day, 'd')}
                </span>

                {hasEvents && (
                  <div className="flex flex-wrap gap-0.5 justify-center mb-0.5">
                    {uniqueTypes.slice(0, 4).map((type, i) => (
                      <div key={i} className={`w-2 h-2 rounded-full ${getDotColor(type)} shadow-sm`} />
                    ))}
                    {events.length > 3 && (
                      <div className="text-[8px] font-bold text-muted-foreground leading-none self-end">+{events.length - 3}</div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-3">
        {FILTER_OPTIONS.filter(f => f.value !== 'all').map(opt => (
          <div key={opt.value} className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <div className={`w-2.5 h-2.5 rounded-full ${opt.dotColor}`} />
            {opt.label}
          </div>
        ))}
      </div>

      {/* Monthly Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <SummaryCard label="Training" value={monthTraining} color="text-primary" bg="bg-primary/10 border-primary/20" />
        <SummaryCard label="Sparring" value={monthSparring} color="text-accent" bg="bg-accent/10 border-accent/20" />
        <SummaryCard label="Competitions" value={monthComps} color="text-yellow-400" bg="bg-yellow-400/10 border-yellow-400/20" />
        <SummaryCard label="1-2-1 Sessions" value={monthOOO} color="text-purple-400" bg="bg-purple-400/10 border-purple-400/20" />
      </div>
    </div>
  );
}

function SummaryCard({ label, value, color, bg }: { label: string; value: number; color: string; bg: string }) {
  return (
    <div className={`rounded-2xl p-4 border text-center ${bg}`}>
      <div className={`text-3xl font-display font-black ${color}`}>{value}</div>
      <div className="text-xs font-bold uppercase text-muted-foreground mt-1">{label} this Month</div>
    </div>
  );
}
