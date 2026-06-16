"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import {
  Calendar,
  Inbox,
  LogOut,
  Settings,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useIntegrationStatus } from "@/hooks/use-inbox";

const navItems = [
  { href: "/inbox", label: "Inbox", icon: Inbox },
  { href: "/calendar", label: "Calendar", icon: Calendar },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const { data: integrations } = useIntegrationStatus();

  const initials = session?.user?.name
    ?.split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() ?? "?";

  return (
    <aside className="flex h-full w-14 flex-col items-center border-r border-border bg-sidebar py-4 gap-2">
      <div className="mb-4 flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <Zap className="h-4 w-4" />
      </div>

      <nav className="flex flex-1 flex-col gap-1">
        {navItems.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            title={label}
            className={cn(
              "flex h-9 w-9 items-center justify-center rounded-lg transition-colors",
              pathname.startsWith(href)
                ? "bg-sidebar-accent text-sidebar-accent-foreground"
                : "text-sidebar-foreground hover:bg-sidebar-accent/50",
            )}
          >
            <Icon className="h-4 w-4" />
          </Link>
        ))}
      </nav>

      <div className="flex flex-col items-center gap-2">
        <div className="flex gap-1">
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              integrations?.gmail ? "bg-green-500" : "bg-muted-foreground/30",
            )}
            title={integrations?.gmail ? "Gmail connected" : "Gmail not connected"}
          />
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              integrations?.googlecalendar ? "bg-green-500" : "bg-muted-foreground/30",
            )}
            title={
              integrations?.googlecalendar ? "Calendar connected" : "Calendar not connected"
            }
          />
        </div>

        <Avatar className="h-8 w-8">
          <AvatarImage src={session?.user?.image ?? undefined} />
          <AvatarFallback className="text-xs">{initials}</AvatarFallback>
        </Avatar>

        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => signOut({ callbackUrl: "/" })}
          title="Sign out"
        >
          <LogOut className="h-4 w-4" />
        </Button>
      </div>
    </aside>
  );
}
