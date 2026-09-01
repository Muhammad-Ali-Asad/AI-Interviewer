"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AudioLines, BarChart3, History, LayoutDashboard, LogOut, Menu, Plus, UserCircle, X } from "lucide-react";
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
    <>
      {nav.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          onClick={onNavigate}
          className={cn(
            "flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted-foreground transition hover:bg-accent hover:text-foreground",
            pathname === item.href && "bg-accent text-foreground",
          )}
        >
          <item.icon className="size-4" />
          {item.label}
        </Link>
      ))}
    </>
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
      <div className="flex min-h-screen items-center justify-center bg-background text-foreground" suppressHydrationWarning>
        <p className="text-sm text-muted-foreground animate-pulse">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground" suppressHydrationWarning>
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-border/80 bg-card/40 p-5 md:flex md:flex-col">
        <Link href="/" className="mb-8 flex items-center gap-2 font-medium">
          <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <AudioLines className="size-4" />
          </span>
          Interview Coach
        </Link>
        <nav className="flex flex-1 flex-col gap-1">
          <NavLinks />
        </nav>
        <div className="rounded-xl border border-border p-3">
          <p className="text-sm font-medium">{user?.full_name ?? "Loading"}</p>
          <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
          <Button
            variant="ghost"
            className="mt-2 w-full justify-start px-2"
            onClick={() => {
              logout();
              router.push("/");
            }}
          >
            <LogOut className="mr-2 size-4" />
            Log out
          </Button>
        </div>
      </aside>

      <div className="fixed inset-x-0 top-0 z-50 flex items-center gap-3 border-b border-border/80 bg-card/80 px-4 py-3 backdrop-blur md:hidden">
        <Button variant="ghost" size="sm" onClick={() => setMobileOpen(!mobileOpen)}>
          {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
        </Button>
        <Link href="/" className="flex items-center gap-2 text-sm font-medium">
          <span className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <AudioLines className="size-3" />
          </span>
          Interview Coach
        </Link>
      </div>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 bg-background/80 backdrop-blur-sm md:hidden" onClick={() => setMobileOpen(false)}>
          <div className="fixed inset-y-0 left-0 w-64 border-r border-border bg-card p-5" onClick={(e) => e.stopPropagation()}>
            <nav className="flex flex-col gap-1">
              <NavLinks onNavigate={() => setMobileOpen(false)} />
            </nav>
            <div className="mt-6 rounded-xl border border-border p-3">
              <p className="text-sm font-medium">{user?.full_name ?? "Loading"}</p>
              <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
              <Button
                variant="ghost"
                className="mt-2 w-full justify-start px-2"
                onClick={() => {
                  logout();
                  router.push("/");
                  setMobileOpen(false);
                }}
              >
                <LogOut className="mr-2 size-4" />
                Log out
              </Button>
            </div>
          </div>
        </div>
      )}

      <main className="md:pl-64 pt-14 md:pt-0">
        <div className="mx-auto max-w-6xl px-4 py-6 md:px-6 md:py-8">{children}</div>
      </main>
    </div>
  );
}
