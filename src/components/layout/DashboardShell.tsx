"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  Activity,
  Bell,
  CalendarDays,
  ChevronDown,
  Coins,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings2,
  Users,
  Video,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { SessionContext } from "@/components/layout/SessionProvider";
import { getNotifications } from "@/lib/db";
import { OdallyLogo } from "@/components/brand/OdallyLogo";

const navItems = [
  { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { label: "Calendar", href: "/dashboard/calendar", icon: CalendarDays },
  { label: "Meetings", href: "/dashboard/meetings", icon: Users },
  { label: "Presentations", href: "/dashboard/videos", icon: Video },
  { label: "Activity", href: "/dashboard/activity", icon: Activity },
  { label: "Billing & Credits", href: "/dashboard/billing", icon: CreditCard },
];

function Brand() {
  return (
    <Link href="/dashboard" className="app-brand flex items-center" aria-label="Odally overview">
      <OdallyLogo animated className="h-8 w-auto text-slate-900" />
    </Link>
  );
}

export function DashboardShell({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <DashboardShellInner>{children}</DashboardShellInner>
    </Suspense>
  );
}

function DashboardShellInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "/dashboard";
  const { user } = React.useContext(SessionContext);
  const notifications = getNotifications(user?.id || "user_1");
  const unreadNotifications = notifications.filter((notification) => !notification.read).length;
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [creditBalance, setCreditBalance] = useState<number | null>(null);

  const loadCredits = React.useCallback(async () => {
    try {
      const res = await fetch("/api/billing/status");
      if (res.ok) {
        const data = await res.json();
        if (typeof data.creditBalance === "number") {
          setCreditBalance(data.creditBalance);
        }
      }
    } catch {}
  }, []);

  useEffect(() => {
    loadCredits();
    const handleCreditsUpdated = () => loadCredits();
    window.addEventListener("odally:credits-updated", handleCreditsUpdated);
    return () => window.removeEventListener("odally:credits-updated", handleCreditsUpdated);
  }, [loadCredits, pathname]);

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    setProfileOpen(false);
    setMobileMenuOpen(false);
    await signOut({ callbackUrl: "/login" });
  };

  const pageTitle =
    navItems.find((item) => item.href === pathname || (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`)))?.label ??
    (pathname.includes("/schedule")
      ? "Schedule meeting"
      : pathname.includes("/meetings/")
      ? "Meeting details"
      : pathname.includes("/settings")
      ? "Settings"
      : "Workspace");

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
        setProfileOpen(false);
        setNotificationsOpen(false);
      }
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, []);
  useEffect(() => setMobileMenuOpen(false), [pathname]);

  const navigation = (
    <>
      <div className="app-sidebar__label">WORKSPACE</div>
      <div className="app-sidebar__links">
        {navItems.map(({ label, href, icon: Icon }) => {
          const active = href === "/dashboard" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              title={label}
              className={cn("app-sidebar__link", active && "is-active")}
            >
              <Icon aria-hidden="true" />
              <span>{label}</span>
            </Link>
          );
        })}
      </div>
      <div className="app-sidebar__bottom">
        <Link
          href="/dashboard/settings"
          aria-current={pathname.startsWith("/dashboard/settings") ? "page" : undefined}
          className={cn("app-sidebar__link", pathname.startsWith("/dashboard/settings") && "is-active")}
          title="Settings"
        >
          <Settings2 aria-hidden="true" />
          <span>Settings</span>
        </Link>
        <button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
          className="app-sidebar__link app-sidebar__logout"
          title="Log out"
        >
          <LogOut aria-hidden="true" />
          <span>{signingOut ? "Logging out..." : "Log out"}</span>
        </button>
      </div>
    </>
  );

  return (
    <div className="app-shell">
      <aside className="app-sidebar" aria-label="Workspace navigation">
        <Brand />
        {navigation}
      </aside>
      <div className="app-main">
        <header className="app-topbar">
          <button
            type="button"
            className="app-icon-button app-mobile-toggle"
            aria-label={mobileMenuOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((open) => !open)}
          >
            {mobileMenuOpen ? <X /> : <Menu />}
          </button>
          <div className="app-mobile-brand">
            <Brand />
          </div>
          <div className="app-topbar__context" aria-live="polite">
            {pageTitle}
          </div>
          <div className="app-topbar__actions">
            {creditBalance !== null && (
              <Link
                href="/dashboard/billing"
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                  creditBalance <= 10
                    ? "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
                    : "border-sky-200 bg-sky-50 text-[#087c9f] hover:bg-sky-100"
                )}
                title="View credits & usage"
              >
                <Coins className="h-3.5 w-3.5" />
                <span>{creditBalance.toLocaleString()} credits</span>
              </Link>
            )}
            <div className="app-popover-wrap">
              <button
                type="button"
                className="app-icon-button"
                aria-label={`Notifications${unreadNotifications ? `, ${unreadNotifications} unread` : ""}`}
                aria-expanded={notificationsOpen}
                onClick={() => {
                  setNotificationsOpen((open) => !open);
                  setProfileOpen(false);
                }}
              >
                <Bell />
                {unreadNotifications > 0 && <span className="app-notification-dot" aria-hidden="true" />}
              </button>
              {notificationsOpen && (
                <div className="app-popover app-notification-popover">
                  <div className="app-popover__title">Notifications</div>
                  {notifications.length ? (
                    notifications
                      .slice()
                      .reverse()
                      .map((notification) => (
                        <p className="app-popover__item" key={notification.id}>
                          <span className={notification.read ? "app-notification-read" : "app-status-dot"} />
                          <span>
                            <strong>{notification.title}</strong>
                            <br />
                            {notification.message}
                          </span>
                        </p>
                      ))
                  ) : (
                    <p className="app-popover__item">You&apos;re all caught up.</p>
                  )}
                </div>
              )}
            </div>
            <div className="app-popover-wrap">
              <button
                type="button"
                className="app-profile-button"
                aria-expanded={profileOpen}
                onClick={() => {
                  setProfileOpen((open) => !open);
                  setNotificationsOpen(false);
                }}
              >
                <span className="app-avatar" aria-hidden="true">
                  {user?.name?.trim().charAt(0).toUpperCase() || "M"}
                </span>
                <span className="app-profile-name">{user?.name || "Account"}</span>
                <ChevronDown aria-hidden="true" />
              </button>
              {profileOpen && (
                <div className="app-popover app-profile-popover">
                  <div className="app-popover__identity">
                    <strong>{user?.name || "Account"}</strong>
                    <span>{user?.email || ""}</span>
                  </div>
                  <Link href="/dashboard/billing" className="app-popover__link" onClick={() => setProfileOpen(false)}>
                    Billing &amp; Credits{creditBalance !== null ? ` (${creditBalance})` : ""}
                  </Link>
                  <Link href="/dashboard/settings" className="app-popover__link" onClick={() => setProfileOpen(false)}>
                    Account settings
                  </Link>
                  <Link href="/dashboard/videos" className="app-popover__link" onClick={() => setProfileOpen(false)}>
                    Presentations
                  </Link>
                  <button
                    type="button"
                    className="app-popover__link app-popover__logout"
                    disabled={signingOut}
                    onClick={handleSignOut}
                  >
                    <LogOut aria-hidden="true" />
                    <span>{signingOut ? "Logging out..." : "Log out"}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>
        {mobileMenuOpen && (
          <button className="app-drawer-backdrop" aria-label="Close navigation" onClick={() => setMobileMenuOpen(false)} />
        )}
        <aside className={cn("app-mobile-drawer", mobileMenuOpen && "is-open")} aria-label="Mobile workspace navigation" aria-hidden={!mobileMenuOpen}>
          {navigation}
        </aside>
        <main className="app-content">{children}</main>
      </div>
    </div>
  );
}
