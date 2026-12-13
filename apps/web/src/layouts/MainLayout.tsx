import { CalendarCheck2, LayoutDashboard, LogOut, Menu, ShieldCheck, Ticket } from "lucide-react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { NocturneLogo } from "@/components/domain";
import {
  Avatar,
  Badge,
  Button,
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  IconButton,
} from "@/components/ui";
import { useLogoutMutation } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/authStore";
import { useUiStore } from "@/stores/uiStore";

export function MainLayout() {
  const user = useAuthStore((s) => s.user);
  const mobileNavOpen = useUiStore((s) => s.mobileNavOpen);
  const setMobileNavOpen = useUiStore((s) => s.setMobileNavOpen);
  const logoutMutation = useLogoutMutation();
  const navigate = useNavigate();

  const navLinks = [
    { to: "/", label: "Discover", end: true },
    { to: "/events", label: "Events", end: false },
    ...(user
      ? [
          { to: "/dashboard", label: "Dashboard", end: true },
          { to: "/bookings", label: "My Bookings", end: true },
        ]
      : []),
    ...(user?.role === "ADMIN" ? [{ to: "/admin", label: "Admin", end: false }] : []),
  ];

  const handleLogout = () => {
    logoutMutation.mutate(undefined, {
      onSettled: () => navigate("/"),
    });
  };

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-[40] border-b border-white/[0.09] bg-[#08090D]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link to="/" className="focus-visible:outline-none">
            <NocturneLogo />
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
            {navLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  cn(
                    "rounded-xl px-3.5 py-2 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-[#191F2B] text-[#C6F36A]"
                      : "text-[#A1A7B4] hover:bg-white/[0.04] hover:text-[#F5F3EE]",
                  )
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    aria-label="Account menu"
                    className="flex items-center gap-2.5 rounded-full border border-white/[0.1] bg-[#121722] py-1 pl-1.5 pr-3 text-left transition-colors hover:border-white/[0.2]"
                  >
                    <Avatar name={user.name} className="h-7 w-7" />
                    <span className="max-w-[140px] truncate text-xs font-medium text-[#F5F3EE]">
                      {user.name}
                    </span>
                    {user.role === "ADMIN" && <Badge variant="lime">Admin</Badge>}
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <div className="px-3 py-2">
                    <p className="text-xs font-semibold text-[#F5F3EE]">{user.name}</p>
                    <p className="text-[11px] text-[#697181]">{user.email}</p>
                  </div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => navigate("/dashboard")}>
                    <LayoutDashboard className="h-4 w-4" />
                    Dashboard
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => navigate("/bookings")}>
                    <Ticket className="h-4 w-4" />
                    My Bookings
                  </DropdownMenuItem>
                  {user.role === "ADMIN" && (
                    <DropdownMenuItem onSelect={() => navigate("/admin")}>
                      <ShieldCheck className="h-4 w-4" />
                      Admin Studio
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={handleLogout} className="text-[#F16D76]">
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <>
                <Button variant="ghost" size="sm" asChild>
                  <Link to="/login">Sign In</Link>
                </Button>
                <Button size="sm" asChild>
                  <Link to="/register">Create Account</Link>
                </Button>
              </>
            )}
          </div>

          <IconButton
            label="Open navigation menu"
            variant="secondary"
            className="md:hidden"
            onClick={() => setMobileNavOpen(true)}
          >
            <Menu className="h-5 w-5" />
          </IconButton>
        </div>
      </header>

      <Drawer open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
        <DrawerContent>
          <DrawerTitle className="sr-only">Navigation Menu</DrawerTitle>
          <DrawerDescription className="sr-only">Primary site navigation</DrawerDescription>
          <NocturneLogo showSubtext />
          <nav aria-label="Mobile" className="mt-8 flex flex-col gap-1.5">
            {navLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                onClick={() => setMobileNavOpen(false)}
                className={({ isActive }) =>
                  cn(
                    "rounded-xl px-4 py-3 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-[#191F2B] text-[#C6F36A]"
                      : "text-[#A1A7B4] hover:bg-white/[0.05] hover:text-[#F5F3EE]",
                  )
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="mt-auto border-t border-white/[0.09] pt-5">
            {user ? (
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <Avatar name={user.name} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#F5F3EE]">{user.name}</p>
                    <p className="truncate text-xs text-[#697181]">{user.email}</p>
                  </div>
                </div>
                <Button
                  variant="danger"
                  className="w-full"
                  onClick={() => {
                    setMobileNavOpen(false);
                    handleLogout();
                  }}
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </Button>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                <Button
                  variant="secondary"
                  className="w-full"
                  asChild
                  onClick={() => setMobileNavOpen(false)}
                >
                  <Link to="/login">Sign In</Link>
                </Button>
                <Button className="w-full" asChild onClick={() => setMobileNavOpen(false)}>
                  <Link to="/register">Create Account</Link>
                </Button>
              </div>
            )}
          </div>
        </DrawerContent>
      </Drawer>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-white/[0.09] bg-[#0D1017]/80">
        <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-12 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div>
            <NocturneLogo showSubtext />
            <p className="mt-3 max-w-md text-xs leading-relaxed text-[#697181]">
              Editorial live event discovery and atomic seat reservation engineered with strict
              transactional inventory integrity.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs text-[#A1A7B4]">
            <Link to="/events" className="hover:text-[#C6F36A]">
              Explore Events
            </Link>
            <Link to="/bookings" className="hover:text-[#C6F36A]">
              My Bookings
            </Link>
            <a
              href="/api/docs"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-[#C6F36A]"
            >
              <CalendarCheck2 className="h-3.5 w-3.5" />
              API Reference
            </a>
            <span className="text-[#697181]">© {new Date().getFullYear()} NOCTURNE</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
