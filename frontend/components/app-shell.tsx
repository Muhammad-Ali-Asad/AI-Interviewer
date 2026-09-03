"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  AudioLines,
  BarChart3,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  UserCircle,
  X,
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const nav = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/interviews/new", label: "New interview", icon: Plus },
  { href: "/dashboard/interviews", label: "History", icon: History },
  { href: "/dashboard/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/dashboard/profile", label: "Profile", icon: UserCircle },
];

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <div className="space-y-0.5">
      {nav.map((item) => {
        const isActive =
          item.href === "/dashboard"
            ? pathname === "/dashboard"
            : pathname.startsWith(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-150",
              isActive
                ? "bg-primary/10 text-primary font-semibold"
                : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
            )}
          >
            <item.icon
              className={cn("size-4 shrink-0", isActive ? "text-primary" : "text-muted-foreground")}
              strokeWidth={isActive ? 2.2 : 1.8}
            />
            {item.label}
          </Link>
        );
      })}
    </div>
  );
}

function UserCard({ onLogout }: { onLogout: () => void }) {
  const { user } = useAuth();
  return (
    <div className="rounded-xl border border-border bg-card/60 p-3 shadow-xs">
      <div className="flex items-center gap-2.5">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
          {user?.full_name ? user.full_name[0].toUpperCase() : "U"}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-semibold leading-tight">{user?.full_name ?? "User"}</p>
          <p className="truncate text-[11px] text-muted-foreground">{user?.email}</p>
        </div>
      </div>
      <Button
        variant="ghost"
        size="sm"
        className="mt-2.5 h-7 w-full justify-start px-2 text-xs text-muted-foreground hover:text-destructive"
        onClick={onLogout}
      >
        <LogOut className="mr-1.5 size-3.5" />
        Log out
      </Button>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted && !loading && !user) {
      router.replace("/login");
    }
  }, [mounted, loading, user, router]);

  if (!mounted || loading || !user) {
    return (
      <div
        className="flex min-h-screen items-center justify-center bg-background text-foreground"
        suppressHydrationWarning
      >
        <div className="flex flex-col items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground animate-pulse">
            <AudioLines className="size-5" />
          </span>
          <p className="text-xs text-muted-foreground">Loading Interview Coach…</p>
        </div>
      </div>
    );
  }

  function handleLogout() {
    logout();
    router.push("/");
  }

  return (
    <div className="min-h-screen bg-background text-foreground" suppressHydrationWarning>
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col justify-between border-r border-border/80 bg-sidebar p-4 md:flex">
        <div className="space-y-6">
          <Link href="/" className="flex items-center gap-2.5 px-2">
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs shadow-primary/30">
              <AudioLines className="size-4" strokeWidth={2} />
            </span>
            <span className="text-sm font-semibold tracking-tight">Interview Coach</span>
          </Link>
          <nav>
            <NavLinks />
          </nav>
        </div>
        <UserCard onLogout={handleLogout} />
      </aside>

      {/* Mobile top bar */}
      <div className="fixed inset-x-0 top-0 z-50 flex items-center justify-between border-b border-border/80 bg-background/80 px-4 py-3 backdrop-blur md:hidden">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <AudioLines className="size-3.5" />
          </span>
          <span className="text-sm font-semibold">Interview Coach</span>
        </Link>
        <Button variant="ghost" size="sm" onClick={() => setMobileOpen(!mobileOpen)}>
          {mobileOpen ? <X className="size-4" /> : <Menu className="size-4" />}
        </Button>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-background/80 backdrop-blur-sm md:hidden"
          onClick={() => setMobileOpen(false)}
        >
          <div
            className="fixed inset-y-0 left-0 flex w-64 flex-col justify-between border-r border-border bg-sidebar p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-6">
              <Link href="/" className="flex items-center gap-2.5 px-2">
                <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <AudioLines className="size-4" />
                </span>
                <span className="text-sm font-semibold">Interview Coach</span>
              </Link>
              <nav>
                <NavLinks onNavigate={() => setMobileOpen(false)} />
              </nav>
            </div>
            <UserCard
              onLogout={() => {
                handleLogout();
                setMobileOpen(false);
              }}
            />
          </div>
        </div>
      )}

      {/* Main content */}
      <main className="md:pl-60 pt-14 md:pt-0">
        <div className="mx-auto max-w-5xl px-4 py-8 md:px-8 md:py-10">{children}</div>
      </main>
    </div>
  );
}
