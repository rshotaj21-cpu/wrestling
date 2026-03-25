import { useState } from "react";
import { Link, useLocation } from "wouter";
import {
  Home, Dumbbell, Swords, BookOpen, Calendar, Target, Trophy,
  Users, BarChart3, Weight, Network, Heart, LayoutGrid, X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

const navItems = [
  { href: "/",                      label: "Home",    icon: Home },
  { href: "/sessions",              label: "Sessions", icon: Dumbbell },
  { href: "/sparring",              label: "Sparring", icon: Swords },
  { href: "/strength-conditioning", label: "S&C",     icon: Weight },
  { href: "/techniques",            label: "Library",  icon: BookOpen },
  { href: "/focus",                 label: "Focus",   icon: Target },
  { href: "/game-tree",             label: "Systems", icon: Network },
  { href: "/goals",                 label: "Goals",   icon: Heart },
  { href: "/calendar",              label: "Calendar", icon: Calendar },
  { href: "/competitions",          label: "Comps",   icon: Trophy },
  { href: "/one-on-one",            label: "1-2-1",   icon: Users },
  { href: "/stats",                 label: "Stats",   icon: BarChart3 },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const [navOpen, setNavOpen] = useState(false);

  const activeItem = navItems.find(n => n.href === "/" ? location === "/" : location.startsWith(n.href));

  return (
    <div className="min-h-screen bg-background flex flex-col md:flex-row">
      {/* Mobile Top Header */}
      <header className="md:hidden flex items-center justify-between px-4 py-3 border-b border-border/50 bg-background/90 backdrop-blur-lg sticky top-0 z-40">
        <h1 className="font-display font-bold text-xl tracking-wider text-primary uppercase italic">
          Wrestling<span className="text-foreground">Notes</span>
        </h1>
        {activeItem && (
          <div className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground">
            <activeItem.icon className="w-3.5 h-3.5" />
            {activeItem.label}
          </div>
        )}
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
      <main className="flex-1 pb-28 md:pb-0 overflow-x-hidden">
        <div className="max-w-5xl mx-auto w-full p-4 md:p-8">
          {children}
        </div>
      </main>

      {/* ── MOBILE: Floating Nav ── */}
      <div className="md:hidden">
        {/* Overlay backdrop */}
        <AnimatePresence>
          {navOpen && (
            <motion.div
              key="overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="fixed inset-0 z-40 bg-background/70 backdrop-blur-md"
              onClick={() => setNavOpen(false)}
            />
          )}
        </AnimatePresence>

        {/* Nav grid popup */}
        <AnimatePresence>
          {navOpen && (
            <motion.div
              key="nav-grid"
              initial={{ opacity: 0, y: 20, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.96 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="fixed bottom-24 left-4 right-4 z-50 bg-card/95 backdrop-blur-xl border border-border/60 rounded-3xl shadow-2xl p-4"
            >
              <div className="grid grid-cols-4 gap-1.5">
                {navItems.map((item) => {
                  const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
                  const Icon = item.icon;
                  return (
                    <Link key={item.href} href={item.href} onClick={() => setNavOpen(false)}>
                      <div className={cn(
                        "flex flex-col items-center gap-1.5 py-3 px-1 rounded-2xl transition-all cursor-pointer",
                        isActive
                          ? "bg-primary/15 text-primary"
                          : "text-muted-foreground hover:bg-white/5 hover:text-foreground"
                      )}>
                        {isActive && (
                          <span className="absolute w-1 h-1 bg-primary rounded-full -translate-y-4 opacity-0" />
                        )}
                        <Icon className={cn("w-5 h-5 transition-colors", isActive ? "text-primary" : "text-muted-foreground/70")} />
                        <span className={cn("text-[9px] font-bold leading-none text-center", isActive ? "text-primary" : "text-muted-foreground/60")}>
                          {item.label}
                        </span>
                        {isActive && (
                          <span className="absolute bottom-1.5 w-4 h-0.5 bg-primary rounded-full" />
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* FAB button */}
        <motion.button
          onClick={() => setNavOpen(v => !v)}
          whileTap={{ scale: 0.92 }}
          className={cn(
            "fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full flex items-center justify-center shadow-2xl transition-all duration-200",
            navOpen
              ? "bg-foreground text-background shadow-foreground/20"
              : "bg-primary text-primary-foreground shadow-primary/40"
          )}
        >
          <AnimatePresence mode="wait">
            {navOpen ? (
              <motion.div key="close" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.15 }}>
                <X className="w-6 h-6" />
              </motion.div>
            ) : (
              <motion.div key="open" initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: -90, opacity: 0 }} transition={{ duration: 0.15 }}>
                <LayoutGrid className="w-6 h-6" />
              </motion.div>
            )}
          </AnimatePresence>
        </motion.button>
      </div>
    </div>
  );
}
