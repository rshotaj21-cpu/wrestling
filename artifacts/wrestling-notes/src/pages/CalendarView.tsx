import { useState } from "react";
import { useGetSessions } from "@workspace/api-client-react";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isToday, isSameDay, subMonths, addMonths } from "date-fns";
import { ChevronLeft, ChevronRight, Dumbbell } from "lucide-react";
import { Button } from "@/components/ui/DialogComponents";

export default function CalendarView() {
  const [currentDate, setCurrentDate] = useState(new Date());
  
  // Use month and year params for backend if it supports it, else fetch all and filter
  const { data: sessions, isLoading } = useGetSessions({ 
    month: currentDate.getMonth() + 1, 
    year: currentDate.getFullYear() 
  });

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(monthStart);
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });

  const nextMonth = () => setCurrentDate(addMonths(currentDate, 1));
  const prevMonth = () => setCurrentDate(subMonths(currentDate, 1));

  // Determine starting blank days to align grid
  const startDayOfWeek = monthStart.getDay(); 
  const blanks = Array(startDayOfWeek).fill(null);

  const getSessionsForDay = (day: Date) => {
    return sessions?.filter(s => isSameDay(new Date(s.date), day)) || [];
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-display font-black uppercase italic">Calendar</h1>
          <p className="text-muted-foreground text-sm">Visual training record.</p>
        </div>
        <div className="flex items-center gap-4">
          <button onClick={prevMonth} className="p-2 bg-secondary rounded-lg hover:bg-white/10 transition-colors">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <span className="font-display font-bold text-xl min-w-[120px] text-center">
            {format(currentDate, 'MMMM yyyy')}
          </span>
          <button onClick={nextMonth} className="p-2 bg-secondary rounded-lg hover:bg-white/10 transition-colors">
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="bg-card border border-border/50 rounded-3xl p-4 md:p-8">
        <div className="grid grid-cols-7 gap-1 md:gap-2 mb-2">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
            <div key={day} className="text-center text-xs font-bold text-muted-foreground uppercase py-2">
              {day}
            </div>
          ))}
        </div>
        
        <div className="grid grid-cols-7 gap-1 md:gap-2">
          {blanks.map((_, i) => (
            <div key={`blank-${i}`} className="aspect-square rounded-xl bg-secondary/10" />
          ))}
          
          {daysInMonth.map(day => {
            const daySessions = getSessionsForDay(day);
            const hasSessions = daySessions.length > 0;
            const isCurrentMonth = isSameMonth(day, currentDate);
            const isTodayDate = isToday(day);

            return (
              <div 
                key={day.toString()} 
                className={`
                  aspect-square rounded-xl flex flex-col p-1 md:p-2 border transition-all
                  ${!isCurrentMonth ? 'opacity-30 border-transparent' : 'border-border/20 bg-secondary/20'}
                  ${isTodayDate ? 'border-primary bg-primary/5 ring-1 ring-primary/50' : ''}
                  ${hasSessions ? 'hover:border-primary/50 cursor-pointer' : ''}
                `}
              >
                <div className={`text-xs md:text-sm font-bold ${isTodayDate ? 'text-primary' : 'text-muted-foreground'}`}>
                  {format(day, 'd')}
                </div>
                
                <div className="mt-auto flex flex-wrap gap-1">
                  {daySessions.slice(0,3).map((s, i) => (
                    <div key={i} className="w-1.5 h-1.5 md:w-2 md:h-2 rounded-full bg-primary" title={s.title} />
                  ))}
                  {daySessions.length > 3 && <div className="w-1.5 h-1.5 md:w-2 md:h-2 rounded-full bg-muted-foreground" />}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-primary/10 border border-primary/20 rounded-2xl p-4 text-center">
          <div className="text-3xl font-display font-black text-primary">{sessions?.length || 0}</div>
          <div className="text-xs font-bold uppercase text-primary/80 mt-1">Sessions this Month</div>
        </div>
      </div>
    </div>
  );
}
