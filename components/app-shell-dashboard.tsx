
"use client";

import Link from 'next/link';
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarFooter,
  SidebarTrigger,
  SidebarInset,
  SidebarSeparator,
} from '@/components/ui/sidebar';
import { LayoutGrid, Printer, CircleDollarSign, Box, Home, Settings } from 'lucide-react';
import { useSettings } from '@/hooks/use-settings';

type AppShellProps = {
  children: React.ReactNode;
  title: string;
};

export function AppShellDashboard({ children, title }: AppShellProps) {
    const { logoUrl, logoSize } = useSettings();
  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader>
          <div className="flex items-center justify-center p-2">
             {logoUrl && <img src={logoUrl} alt="Logo" className="w-auto" style={{ height: `${logoSize}px`}} />}
          </div>
        </SidebarHeader>
        <SidebarContent>
          <SidebarMenu>
            <SidebarMenuItem>
              <Link href="/" passHref>
                <SidebarMenuButton asChild tooltip="Resumen" isActive>
                  <span>
                    <Home />
                    <span>Resumen</span>
                  </span>
                </SidebarMenuButton>
              </Link>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <Link href="/orders" passHref>
                <SidebarMenuButton asChild tooltip="Pedidos y Presupuestos">
                  <span>
                    <LayoutGrid />
                    <span>Pedidos</span>
                  </span>
                </SidebarMenuButton>
              </Link>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <Link href="/inventory" passHref>
                <SidebarMenuButton asChild tooltip="Inventario">
                  <span>
                    <Printer />
                    <span>Inventario</span>
                  </span>
                </SidebarMenuButton>
              </Link>
            </SidebarMenuItem>
             <SidebarMenuItem>
              <Link href="/models" passHref>
                <SidebarMenuButton asChild tooltip="Modelos">
                  <span>
                    <Box />
                    <span>Modelos</span>
                  </span>
                </SidebarMenuButton>
              </Link>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <Link href="/accounting" passHref>
                <SidebarMenuButton asChild tooltip="Contabilidad">
                   <span>
                    <CircleDollarSign />
                    <span>Contabilidad</span>
                  </span>
                </SidebarMenuButton>
              </Link>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarContent>
        <SidebarFooter>
            <SidebarSeparator />
            <SidebarMenu>
                <SidebarMenuItem>
                  <Link href="/settings" passHref>
                    <SidebarMenuButton asChild tooltip="Ajustes">
                      <span>
                        <Settings />
                        <span>Ajustes</span>
                      </span>
                    </SidebarMenuButton>
                  </Link>
                </SidebarMenuItem>
            </SidebarMenu>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <header className="flex items-center justify-between p-4 border-b bg-card md:bg-transparent">
          <div className="flex items-center gap-2">
            <SidebarTrigger className="md:hidden" />
            <h2 className="text-2xl font-headline font-bold">{title}</h2>
          </div>
        </header>
        <main className="p-4">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  );
}
