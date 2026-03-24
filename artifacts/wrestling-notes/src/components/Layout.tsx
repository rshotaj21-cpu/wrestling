import { Link, useLocation } from "wouter";
import { Home, Dumbbell, Swords, BookOpen, Calendar, Target, Trophy, Users, BarChart3, Weight, Network, Heart } from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/",                      label: "Home",   shortLabel: "Home",  icon: Home },
  { href: "/sessions",              label: "Sessions", shortLabel: "Train", icon: Dumbbell },
  { href: "/sparring",              label: "Sparring", shortLabel: "Spar",  icon: Swords },
  { href: "/strength-conditioning", label: "S&C",    shortLabel: "S&C",   icon: Weight },
  { href: "/techniques",            label: "Library", shortLabel: "Lib",   icon: BookOpen },
  { href: "/focus",                 label: "Focus",  shortLabel: "Focus", icon: Target },
  { href: "/game-tree",             label: "Systems", shortLabel: "Game",  icon: Network },
  { href: "/goals",                 label: "Goals",  shortLabel: "Goals", icon: Heart },
  { href: "/calendar",              label: "Calendar", shortLabel: "Cal",  icon: Calendar },
  { href: "/competitions",          label: "Comps",  shortLabel: "Comps", icon: Trophy },
  { href: "/one-on-one",            label: "1-2-1",  shortLabel: "1-2-1", icon: Users },
  { href: "/stats",                 label: "Stats",  shortLabel: "Stats", icon: BarChart3 },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  return (
    <div className="min-h-screen bg-background flex flex-col md:flex-row">
      {/* Mobile Top Header */}
      <header className="md:hidden flex items-center justify-between p-4 border-b border-border/50 bg-background/80 backdrop-blur-lg sticky top-0 z-40">
        <h1 className="font-display font-bold text-xl tracking-wider text-primary uppercase italic">
          Wrestling<span className="text-foreground">Notes</span>
        </h1>
      </header>

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-56 border-r border-border/50 bg-card/30 p-4 sticky top-0 h-screen shrink-0">
        <h1 className="font-display font-bold text-xl tracking-wider text-primary uppercase italic mb-6">
          Wrestling<span className="text-foreground">Notes</span>
        </h1>
        <nav className="flex-1 space-y-0.5">
          {navItems.map((item) => {
            const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href} className="block">
                <div className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group cursor-pointer",
                  isActive
                    ? "bg-primary text-primary-foreground font-semibold shadow-lg shadow-primary/20"
                    : "text-muted-foreground hover:bg-white/5 hover:text-foreground"
                )}>
                  <Icon className={cn("w-4 h-4 shrink-0", isActive ? "text-primary-foreground" : "text-muted-foreground group-hover:text-primary")} />
                  <span className="text-sm">{item.label}</span>
                </div>
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 pb-24 md:pb-0 overflow-x-hidden">
        <div className="max-w-5xl mx-auto w-full p-4 md:p-8">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Nav — all 12 items, no scrolling */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 border-t border-border/50 bg-background/98 backdrop-blur-xl pb-safe z-50 shadow-[0_-4px_20px_rgba(0,0,0,0.4)]">
        <div className="flex items-stretch py-1">
          {navItems.map((item) => {
            const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href} className="flex-1 min-w-0">
                <div className={cn(
                  "flex flex-col items-center justify-center gap-[3px] py-1.5 relative cursor-pointer",
                )}>
                  {isActive && (
                    <span className="absolute top-0 left-1/2 -translate-x-1/2 w-4 h-[2px] bg-primary rounded-full" />
                  )}
                  <Icon
                    style={{ width: 16, height: 16 }}
                    className={cn(
                      "transition-colors",
                      isActive ? "text-primary" : "text-muted-foreground/55"
                    )}
                  />
                  <span className={cn(
                    "text-[8px] font-semibold leading-none tracking-tight",
                    isActive ? "text-primary" : "text-muted-foreground/55"
                  )}>
                    {item.shortLabel}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
