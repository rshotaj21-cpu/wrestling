import { useGetStats, useGetSessions, useGetCompetitions } from "@workspace/api-client-react";
import { Activity, Trophy, Swords, Calendar as CalendarIcon, ArrowRight, Flame } from "lucide-react";
import { Link } from "wouter";
import { formatDate } from "@/lib/utils";
import { motion } from "framer-motion";

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useGetStats();
  const { data: sessions } = useGetSessions();
  const { data: competitions } = useGetCompetitions();

  const recentSessions = sessions?.slice(0, 3) || [];
  const upcomingComps = competitions?.filter(c => c.status === 'upcoming').slice(0, 2) || [];

  return (
    <div className="space-y-8">
      {/* Hero Section */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl bg-card border border-border/50 box-glow"
      >
        <div className="absolute inset-0 z-0">
          <img 
            src={`${import.meta.env.BASE_URL}images/hero-bg.png`} 
            alt="Wrestling background" 
            className="w-full h-full object-cover opacity-40 mix-blend-overlay"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-card via-card/80 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-card via-card/50 to-transparent" />
        </div>
        
        <div className="relative z-10 p-6 md:p-10 flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
          <div>
            <div className="flex items-center gap-2 text-primary font-bold tracking-wider uppercase text-sm mb-2">
              <Flame className="w-4 h-4" /> Keep the streak alive
            </div>
            <h1 className="text-4xl md:text-5xl font-display font-black text-white uppercase italic">
              Grind <span className="text-primary">Harder.</span>
            </h1>
            <p className="text-muted-foreground mt-2 max-w-md">
              You've logged {stats?.sessionsThisMonth || 0} sessions this month. Consistency builds champions.
            </p>
          </div>
          <Link href="/sessions">
            <div className="px-6 py-3 bg-primary text-primary-foreground font-bold rounded-xl flex items-center gap-2 hover:bg-primary/90 transition-colors shadow-lg shadow-primary/20 cursor-pointer">
              Log Session <ArrowRight className="w-5 h-5" />
            </div>
          </Link>
        </div>
      </motion.div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard 
          title="Sessions (YTD)" 
          value={stats?.sessionsThisYear || 0} 
          icon={Activity} 
          color="text-primary"
          bg="bg-primary/10"
        />
        <StatCard 
          title="Sparring Rounds" 
          value={stats?.totalSparringRounds || 0} 
          icon={Swords} 
          color="text-accent"
          bg="bg-accent/10"
        />
        <StatCard 
          title="Focus Drills" 
          value={stats?.totalFocusSessions || 0} 
          icon={Target} 
          color="text-blue-500"
          bg="bg-blue-500/10"
        />
        <StatCard 
          title="Avg Rating" 
          value={stats?.avgSessionRating?.toFixed(1) || "-"} 
          icon={Star} 
          color="text-yellow-500"
          bg="bg-yellow-500/10"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Recent Sessions */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-display font-bold">Recent Training</h2>
            <Link href="/sessions">
              <span className="text-sm text-primary hover:underline cursor-pointer">View All</span>
            </Link>
          </div>
          
          {recentSessions.length === 0 ? (
             <div className="bg-card border border-border/50 rounded-2xl p-8 text-center text-muted-foreground">
               No recent sessions. Time to train!
             </div>
          ) : (
            <div className="space-y-3">
              {recentSessions.map(session => (
                <div key={session.id} className="bg-card border border-border/50 rounded-2xl p-4 flex items-center justify-between hover:border-primary/50 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-secondary flex items-center justify-center text-muted-foreground">
                      <Dumbbell className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="font-bold text-foreground">{session.title}</h3>
                      <p className="text-xs text-muted-foreground">{formatDate(session.date)} • {session.durationMinutes} min</p>
                    </div>
                  </div>
                  <div className="flex text-yellow-500">
                    {[...Array(session.rating)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-current" />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming Competitions */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-display font-bold">Next Up</h2>
            <Link href="/competitions">
              <span className="text-sm text-primary hover:underline cursor-pointer">View All</span>
            </Link>
          </div>
          
          {upcomingComps.length === 0 ? (
             <div className="bg-card border border-border/50 rounded-2xl p-8 text-center text-muted-foreground">
               No upcoming competitions scheduled.
             </div>
          ) : (
            <div className="space-y-3">
              {upcomingComps.map(comp => (
                <div key={comp.id} className="bg-gradient-to-r from-card to-card/50 border border-border/50 rounded-2xl p-5 relative overflow-hidden group">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full -translate-y-1/2 translate-x-1/2 group-hover:bg-primary/10 transition-colors" />
                  <div className="relative z-10">
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="font-display font-bold text-lg">{comp.name}</h3>
                      <span className="px-2 py-1 rounded bg-primary/20 text-primary text-xs font-bold uppercase tracking-wider">
                        {comp.style}
                      </span>
                    </div>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1"><CalendarIcon className="w-4 h-4" /> {formatDate(comp.date)}</span>
                      {comp.weightClassKg && <span className="flex items-center gap-1"><Dumbbell className="w-4 h-4" /> {comp.weightClassKg}kg</span>}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, color, bg }: any) {
  return (
    <div className="bg-card border border-border/50 rounded-2xl p-4 flex flex-col justify-between hover:bg-white/[0.02] transition-colors">
      <div className="flex justify-between items-center mb-4">
        <span className="text-sm font-medium text-muted-foreground">{title}</span>
        <div className={`p-2 rounded-lg ${bg} ${color}`}>
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <div className="text-3xl font-display font-bold">{value}</div>
    </div>
  );
}

function Target(props: any) { return <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinelinejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg> }
function Star(props: any) { return <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinelinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg> }
function Dumbbell(props: any) { return <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinelinejoin="round"><path d="M14.4 14.4 9.6 9.6"/><path d="M18.657 21.485a2 2 0 1 1-2.829-2.828l-1.767 1.768a2 2 0 1 1-2.829-2.829l6.364-6.364a2 2 0 1 1 2.829 2.829l-1.768 1.767a2 2 0 1 1 2.828 2.829z"/><path d="m21.5 21.5-1.4-1.4"/><path d="M3.9 3.9 2.5 2.5"/><path d="M6.404 12.768a2 2 0 1 1-2.829-2.829l1.768-1.767a2 2 0 1 1-2.828-2.829l6.364 6.364a2 2 0 1 1-2.829 2.829l1.767-1.768a2 2 0 1 1 2.829 2.828z"/></svg> }
