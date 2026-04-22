"use client";

import * as React from "react";
import {
  Clock,
  KeyRound,
  LayoutDashboard,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Sparkles,
  Trash2,
  Wand2,
} from "lucide-react";
import { cn, formatDate, truncate } from "@/lib/utils";
import type { HistoryEntry, TeacherProfile } from "@/lib/types";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export type ViewKey = "dashboard" | "workspace";

interface AppShellProps {
  profile: TeacherProfile;
  view: ViewKey;
  onViewChange: (v: ViewKey) => void;
  history: HistoryEntry[];
  activeHistoryId: string | null;
  onSelectHistory: (entry: HistoryEntry) => void;
  onDeleteHistory: (id: string) => void;
  hasApiKey: boolean;
  hydrated: boolean;
  onOpenSettings: () => void;
  onSignOut: () => void;
  topbarTitle: string;
  topbarSubtitle?: string;
  topbarActions?: React.ReactNode;
  children: React.ReactNode;
}

export function AppShell(props: AppShellProps) {
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [collapsed, setCollapsed] = React.useState(false);

  return (
    <div className="relative flex min-h-screen bg-surface-base">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-sm md:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden
        />
      )}

      <Sidebar
        {...props}
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div
        className={cn(
          "flex min-h-screen min-w-0 flex-1 flex-col transition-[padding] duration-200",
          collapsed ? "md:pl-[72px]" : "md:pl-[260px]",
        )}
      >
        <Topbar
          title={props.topbarTitle}
          subtitle={props.topbarSubtitle}
          actions={props.topbarActions}
          onOpenMobileNav={() => setMobileOpen(true)}
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((v) => !v)}
          hasApiKey={props.hasApiKey}
          hydrated={props.hydrated}
        />

        <main className="min-w-0 flex-1 px-4 pb-12 pt-6 md:px-8">
          <div className="mx-auto w-full max-w-[1240px]">{props.children}</div>
        </main>
      </div>
    </div>
  );
}

function Sidebar({
  profile,
  view,
  onViewChange,
  history,
  activeHistoryId,
  onSelectHistory,
  onDeleteHistory,
  onOpenSettings,
  onSignOut,
  collapsed,
  mobileOpen,
  onCloseMobile,
}: AppShellProps & {
  collapsed: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}) {
  const navItems: {
    id: ViewKey;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "workspace", label: "Workspace", icon: Wand2 },
  ];

  return (
    <aside
      className={cn(
        "fixed inset-y-0 left-0 z-50 flex flex-col border-r border-border bg-card transition-[width,transform] duration-200",
        collapsed ? "md:w-[72px]" : "md:w-[260px]",
        "w-[280px]",
        mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0",
      )}
    >
      <div
        className={cn(
          "flex h-16 items-center gap-2 border-b border-border px-4",
          collapsed && "justify-center px-2",
        )}
      >
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
          <Wand2 className="h-4.5 w-4.5" />
        </div>
        {!collapsed && (
          <div className="min-w-0 leading-tight">
            <div className="truncate text-sm font-semibold">Teacher Workflow AI</div>
            <div className="truncate text-[11px] text-muted-foreground">
              Client-side · private · fast
            </div>
          </div>
        )}
      </div>

      <nav className="flex flex-col gap-1 p-3">
        {navItems.map((item) => {
          const active = view === item.id;
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onViewChange(item.id);
                onCloseMobile();
              }}
              className={cn(
                "flex items-center gap-3 rounded-md px-2.5 py-2 text-sm font-medium transition-colors",
                collapsed && "justify-center",
                active
                  ? "bg-primary-soft text-primary"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
              aria-current={active ? "page" : undefined}
              title={collapsed ? item.label : undefined}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {!collapsed && <span>{item.label}</span>}
            </button>
          );
        })}
      </nav>

      {!collapsed && (
        <div className="min-h-0 flex-1 border-t border-border">
          <div className="flex items-center justify-between px-4 pb-2 pt-4">
            <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              <Clock className="h-3 w-3" />
              Recent
            </div>
            <span className="text-[11px] tabular-nums text-muted-foreground">
              {history.length}
            </span>
          </div>
          <div className="h-[calc(100%-2.5rem)] overflow-y-auto px-2 pb-3 slim-scroll">
            {history.length === 0 ? (
              <div className="px-3 py-4 text-xs leading-relaxed text-muted-foreground">
                Your recent transformations will appear here.
              </div>
            ) : (
              <ul className="flex flex-col gap-0.5">
                {history.slice(0, 40).map((entry) => {
                  const active = entry.id === activeHistoryId;
                  return (
                    <li key={entry.id}>
                      <div
                        className={cn(
                          "group relative flex items-start gap-2 rounded-md px-2.5 py-2 transition-colors",
                          active
                            ? "bg-primary-soft"
                            : "hover:bg-muted",
                        )}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onSelectHistory(entry);
                            onCloseMobile();
                          }}
                          className="min-w-0 flex-1 text-left"
                        >
                          <div
                            className={cn(
                              "line-clamp-1 text-[13px] font-medium",
                              active ? "text-primary" : "text-foreground",
                            )}
                          >
                            {truncate(entry.title, 60)}
                          </div>
                          <div className="mt-0.5 text-[11px] text-muted-foreground">
                            {formatDate(entry.createdAt)}
                          </div>
                        </button>
                        <button
                          type="button"
                          aria-label="Delete"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteHistory(entry.id);
                          }}
                          className="opacity-0 transition-opacity group-hover:opacity-100"
                        >
                          <Trash2 className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}

      <div className="border-t border-border p-2">
        <ProfileCard
          profile={profile}
          collapsed={collapsed}
          onOpenSettings={onOpenSettings}
          onSignOut={onSignOut}
        />
      </div>
    </aside>
  );
}

function Topbar({
  title,
  subtitle,
  actions,
  onOpenMobileNav,
  collapsed,
  onToggleCollapse,
  hasApiKey,
  hydrated,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  onOpenMobileNav: () => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  hasApiKey: boolean;
  hydrated: boolean;
}) {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-card/80 px-4 backdrop-blur md:px-8">
      <button
        type="button"
        onClick={onOpenMobileNav}
        className="inline-flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground hover:bg-muted md:hidden"
        aria-label="Open navigation"
      >
        <PanelLeftOpen className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={onToggleCollapse}
        className="hidden h-9 w-9 items-center justify-center rounded-md text-muted-foreground hover:bg-muted md:inline-flex"
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
      >
        {collapsed ? (
          <PanelLeftOpen className="h-4 w-4" />
        ) : (
          <PanelLeftClose className="h-4 w-4" />
        )}
      </button>

      <div className="min-w-0 flex-1">
        <div className="truncate text-[15px] font-semibold leading-tight">
          {title}
        </div>
        {subtitle && (
          <div className="truncate text-xs text-muted-foreground">
            {subtitle}
          </div>
        )}
      </div>

      <div className="flex items-center gap-2">
        <ApiKeyPill hasKey={hasApiKey} hydrated={hydrated} />
        {actions}
      </div>
    </header>
  );
}

function ApiKeyPill({
  hasKey,
  hydrated,
}: {
  hasKey: boolean;
  hydrated: boolean;
}) {
  if (!hydrated) {
    return (
      <span className="hidden h-7 w-[118px] animate-pulse rounded-full bg-muted sm:block" />
    );
  }
  return (
    <span
      className={cn(
        "hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium sm:inline-flex",
        hasKey
          ? "border-accent/30 bg-accent-soft text-accent"
          : "border-destructive/30 bg-destructive/10 text-destructive",
      )}
    >
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full",
          hasKey ? "bg-accent" : "bg-destructive",
        )}
      />
      {hasKey ? "API key connected" : "No API key"}
    </span>
  );
}

function ProfileCard({
  profile,
  collapsed,
  onOpenSettings,
  onSignOut,
}: {
  profile: TeacherProfile;
  collapsed: boolean;
  onOpenSettings: () => void;
  onSignOut: () => void;
}) {
  const initials = profile.name
    .split(/\s+/)
    .map((s) => s[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className={cn(
            "flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-muted",
            collapsed && "justify-center",
          )}
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">
            {initials || "T"}
          </span>
          {!collapsed && (
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-medium">
                {profile.name}
              </span>
              {(profile.subject || profile.school) && (
                <span className="block truncate text-[11px] text-muted-foreground">
                  {[profile.subject, profile.school].filter(Boolean).join(" · ")}
                </span>
              )}
            </span>
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" side="top" className="w-60">
        <DropdownMenuLabel>
          <div className="text-sm font-semibold text-foreground">
            {profile.name}
          </div>
          {(profile.subject || profile.school) && (
            <div className="mt-0.5 text-xs text-muted-foreground">
              {[profile.subject, profile.school].filter(Boolean).join(" · ")}
            </div>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={onOpenSettings}>
          <KeyRound />
          Connection settings
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={onSignOut}
          className="text-destructive focus:text-destructive"
        >
          <LogOut />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function NewLessonButton({ onClick }: { onClick: () => void }) {
  return (
    <Button variant="accent" onClick={onClick}>
      <Sparkles />
      New lesson
    </Button>
  );
}
