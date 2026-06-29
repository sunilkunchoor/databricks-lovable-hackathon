import { Link, useRouterState } from "@tanstack/react-router";
import { Radar, Radio, Activity, ShieldAlert, Send, Atom, Orbit, Gavel } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarFooter,
} from "@/components/ui/sidebar";

const items = [
  { title: "Global Threat Map", url: "/", icon: Radar },
  { title: "Galaxy Map", url: "/galaxy", icon: Orbit },
  { title: "Signal Intelligence", url: "/sigint", icon: Radio },
  { title: "Species Catalog", url: "/catalog", icon: Atom },
  { title: "Interrogation Room", url: "/interrogation", icon: Gavel },
  { title: "System Observability", url: "/observability", icon: Activity },
  { title: "Submit Sighting", url: "/submit", icon: Send },
];

export function AppSidebar() {
  const currentPath = useRouterState({
    select: (router) => router.location.pathname,
  });
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="border-b border-sidebar-border">
        <div className="flex items-center gap-2 px-2 py-3">
          <div className="flex h-8 w-8 items-center justify-center rounded border border-toxic/30 bg-toxic/10">
            <ShieldAlert className="h-4 w-4 text-toxic" />
          </div>
          <div className="flex flex-col leading-tight group-data-[collapsible=icon]:hidden">
            <span className="text-[10px] tracking-[0.2em] text-muted-foreground">PROJECT</span>
            <span className="text-sm font-bold tracking-widest text-toxic">AEGIS</span>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="text-[10px] tracking-[0.25em]">
            CLASSIFIED MODULES
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => {
                const active = currentPath === item.url;
                return (
                  <SidebarMenuItem key={item.url}>
                    <SidebarMenuButton asChild isActive={active} tooltip={item.title}>
                      <Link to={item.url} className="flex items-center gap-2">
                        <item.icon className="h-4 w-4" />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border">
        <div className="flex items-center gap-2 px-2 py-2 text-[10px] text-muted-foreground group-data-[collapsible=icon]:hidden">
          <span className="pulse-dot inline-block h-2 w-2 rounded-full bg-toxic" />
          <span className="tracking-[0.2em]">SECURE LINK · DATABRICKS</span>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
