import {
  LayoutDashboard, Users, CalendarDays, FileText, LogOut, DollarSign, Ticket,
} from "lucide-react";
import { NavLink } from "@/components/NavLink";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupLabel,
  SidebarGroupContent, SidebarMenu, SidebarMenuItem, SidebarMenuButton,
  SidebarFooter,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";

const items = [
  { title: "Dashboard", url: "/admin/dashboard", icon: LayoutDashboard },
  { title: "Pacientes", url: "/admin/pacientes", icon: Users },
  { title: "Agenda", url: "/admin/agenda", icon: CalendarDays },
  { title: "Créditos", url: "/admin/creditos", icon: Ticket },
  { title: "Exames", url: "/admin/exames", icon: FileText },
  { title: "Financeiro", url: "/admin/financeiro", icon: DollarSign },
];

interface AdminSidebarProps {
  onSignOut: () => void;
}

export function AdminSidebar({ onSignOut }: AdminSidebarProps) {
  return (
    <Sidebar className="border-r border-border">
      <SidebarContent>
        <div className="px-4 py-4">
          <h2 className="font-serif text-lg font-semibold text-foreground">Dra. Mayra</h2>
          <p className="text-xs text-muted-foreground">Medicina de Família</p>
        </div>

        <SidebarGroup>
          <SidebarGroupLabel>Menu</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <NavLink
                      to={item.url}
                      className="hover:bg-accent/50"
                      activeClassName="bg-accent text-accent-foreground font-medium"
                    >
                      <item.icon className="mr-2 h-4 w-4" />
                      <span>{item.title}</span>
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="p-4">
        <Button variant="ghost" size="sm" onClick={onSignOut} className="w-full justify-start gap-2 text-muted-foreground">
          <LogOut className="h-4 w-4" />
          Sair
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
}
