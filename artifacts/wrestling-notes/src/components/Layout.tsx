import { Link, useLocation } from "wouter";
import { 
  Home, 
  Dumbbell, 
  Swords, 
  BookOpen, 
  Calendar, 
  Target, 
  Trophy 
} from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/", label: "Home", icon: Home },
  { href: "/sessions", label: "Sessions", icon: Dumbbell },
  { href: "/sparring", label: "Sparring", icon: Swords },
  { href: "/techniques", label: "Library", icon: BookOpen },
  { href: "/focus", label: "Focus", icon: Target },
  { href: "/calendar", label: "Calendar", icon: Calendar },
  { href: "/competitions", label: "Comps", icon: Trophy },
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
      <aside className="hidden md:flex flex-col w-64 border-r border-border/50 bg-card/30 p-6 sticky top-0 h-screen">
        <h1 className="font-display font-bold text-2xl tracking-wider text-primary uppercase italic mb-10">
          Wrestling<span className="text-foreground">Notes</span>
        </h1>
        <nav className="flex-1 space-y-2">
          {navItems.map((item) => {
            const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href} className="block">
                <div className={cn(
                  "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group cursor-pointer",
                  isActive 
                    ? "bg-primary text-primary-foreground font-semibold shadow-lg shadow-primary/20" 
                    : "text-muted-foreground hover:bg-white/5 hover:text-foreground"
                )}>
                  <Icon className={cn("w-5 h-5", isActive ? "text-primary-foreground" : "text-muted-foreground group-hover:text-primary")} />
                  {item.label}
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

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 border-t border-border/50 bg-background/80 backdrop-blur-xl pb-safe z-50">
        <div className="flex items-center justify-around p-2 overflow-x-auto no-scrollbar">
          {navItems.map((item) => {
            const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href} className="flex-shrink-0">
                <div className="flex flex-col items-center p-2 min-w-[64px] cursor-pointer">
                  <div className={cn(
                    "p-2 rounded-full transition-all duration-300",
                    isActive ? "bg-primary text-primary-foreground shadow-md shadow-primary/30 -translate-y-1" : "text-muted-foreground"
                  )}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className={cn(
                    "text-[10px] mt-1 font-medium transition-colors",
                    isActive ? "text-primary" : "text-muted-foreground"
                  )}>
                    {item.label}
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
