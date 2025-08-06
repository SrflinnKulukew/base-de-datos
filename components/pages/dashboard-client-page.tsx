
"use client";

import { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { db } from '@/lib/firebase';
import { collection, onSnapshot } from 'firebase/firestore';
import { AppShellDashboard } from '@/components/app-shell-dashboard';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { ArrowUpRight, ArrowDownRight, Printer, AlertTriangle, GanttChartSquare, LayoutGrid, CircleDollarSign, ChevronDown } from 'lucide-react';
import type { Order, Filament, Transaction } from '@/lib/types';
import { useSettings } from '@/hooks/use-settings';
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip, Legend } from 'recharts';
import { ChartContainer, ChartTooltipContent } from '../ui/chart';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../ui/dropdown-menu';
import { Badge } from '../ui/badge';


export default function DashboardClientPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [filaments, setFilaments] = useState<Filament[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const { lowStockThreshold } = useSettings();

  useEffect(() => {
    const unsubscribeOrders = onSnapshot(collection(db, 'orders'), (snapshot) => {
        const ordersData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Order));
        setOrders(ordersData);
    });
    
    const unsubscribeFilaments = onSnapshot(collection(db, 'filaments'), (snapshot) => {
        const filamentsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Filament));
        setFilaments(filamentsData);
    });

    const unsubscribeTransactions = onSnapshot(collection(db, 'transactions'), (snapshot) => {
        const transactionsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Transaction));
        setTransactions(transactionsData);
    });

    return () => {
        unsubscribeOrders();
        unsubscribeFilaments();
        unsubscribeTransactions();
    };
  }, []);

  const { summaryStats, filamentUsageData, top5Filaments, lowStockFilaments } = useMemo(() => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    const monthlyTransactions = transactions.filter(t => {
      const tDate = new Date(t.date);
      return tDate.getMonth() === currentMonth && tDate.getFullYear() === currentYear;
    });

    const income = monthlyTransactions
      .filter(t => t.type === 'ingreso')
      .reduce((acc, t) => acc + t.amount, 0);

    const expenses = monthlyTransactions
      .filter(t => t.type === 'egreso')
      .reduce((acc, t) => acc + t.amount, 0);

    const balance = income - expenses;
    
    const materialUsageByType: Record<Filament['material'], number> = {
        PLA: 0,
        ABS: 0,
        PETG: 0,
        TPU: 0,
        Otro: 0,
    };

    const filamentUsageCount: Record<string, number> = {};

    orders.forEach(order => {
      if (order.filamentIds && order.filamentIds.length > 0) {
        order.filamentIds.forEach(filamentId => {
          filamentUsageCount[filamentId] = (filamentUsageCount[filamentId] || 0) + 1;
          const filament = filaments.find(f => f.id === filamentId);
          if (filament && filament.material) {
             if (materialUsageByType[filament.material] !== undefined) {
              materialUsageByType[filament.material]++;
            }
          }
        });
      }
    });
    
    const sortedFilamentUsage = Object.entries(filamentUsageCount)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 5)
        .map(([id, count]) => {
            const filament = filaments.find(f => f.id === id);
            return {
                id,
                name: filament ? `${filament.brand} ${filament.color}` : 'Desconocido',
                count
            };
        });

    const lowStockFilamentsList = filaments.filter(f => f.quantity <= lowStockThreshold);

    const urgentOrder = orders
      .filter(o => o.status !== 'Entregado' && o.status !== 'Listo' && o.status !== 'Garantía' && o.status !== 'Presupuesto')
      .sort((a, b) => {
        const priorityOrder = { 'Alta': 3, 'Media': 2, 'Baja': 1 };
        return priorityOrder[b.priority] - priorityOrder[a.priority];
      })[0];
    
    const filamentChartData = Object.entries(materialUsageByType).map(([name, value]) => ({ name, 'Pedidos': value }));

    return {
        summaryStats: { balance, urgentOrder },
        filamentUsageData: filamentChartData,
        top5Filaments: sortedFilamentUsage,
        lowStockFilaments: lowStockFilamentsList
    };
  }, [orders, filaments, transactions, lowStockThreshold]);

  const chartConfig = {
    Pedidos: {
      label: 'Pedidos',
      color: 'hsl(var(--chart-1))',
    },
  };

  return (
    <AppShellDashboard title="Resumen">
      <div className="space-y-8">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            <Link href="/orders">
                <Card className="hover:bg-card/90 transition-colors cursor-pointer flex items-center p-6">
                    <div className="bg-primary/10 p-3 rounded-full mr-4">
                        <LayoutGrid className="w-6 h-6 text-primary"/>
                    </div>
                    <div>
                        <CardTitle className="text-xl">Pedidos</CardTitle>
                        <CardDescription>Gestionar pedidos y presupuestos</CardDescription>
                    </div>
                </Card>
            </Link>
             <Link href="/inventory">
                <Card className="hover:bg-card/90 transition-colors cursor-pointer flex items-center p-6">
                    <div className="bg-primary/10 p-3 rounded-full mr-4">
                        <Printer className="w-6 h-6 text-primary"/>
                    </div>
                    <div>
                        <CardTitle className="text-xl">Inventario</CardTitle>
                        <CardDescription>Controlar stock de filamentos</CardDescription>
                    </div>
                </Card>
            </Link>
             <Link href="/accounting">
                <Card className="hover:bg-card/90 transition-colors cursor-pointer flex items-center p-6">
                    <div className="bg-primary/10 p-3 rounded-full mr-4">
                        <CircleDollarSign className="w-6 h-6 text-primary"/>
                    </div>
                    <div>
                        <CardTitle className="text-xl">Contabilidad</CardTitle>
                        <CardDescription>Administrar ingresos y egresos</CardDescription>
                    </div>
                </Card>
            </Link>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <Link href="/accounting" passHref>
            <Card className="cursor-pointer hover:bg-muted/50">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Balance del Mes</CardTitle>
                {summaryStats.balance >= 0 ? <ArrowUpRight className="h-4 w-4 text-green-500" /> : <ArrowDownRight className="h-4 w-4 text-red-500" />}
                </CardHeader>
                <CardContent>
                <div className={`text-2xl font-bold ${summaryStats.balance >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                    ${summaryStats.balance.toFixed(2)}
                </div>
                <p className="text-xs text-muted-foreground">Balance de ingresos y egresos</p>
                </CardContent>
            </Card>
          </Link>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Card className="cursor-pointer hover:bg-muted/50">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Filamento Estrella</CardTitle>
                        <ChevronDown className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold truncate">
                            {top5Filaments.length > 0 ? top5Filaments[0].name : 'N/A'}
                        </div>
                        <p className="text-xs text-muted-foreground">Filamento más utilizado en pedidos</p>
                    </CardContent>
                </Card>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-64">
                {top5Filaments.map((filament, index) => (
                    <DropdownMenuItem key={filament.id} className="flex justify-between">
                       <span>{index + 1}. {filament.name}</span>
                       <Badge variant="secondary">{filament.count} usos</Badge>
                    </DropdownMenuItem>
                ))}
                {top5Filaments.length === 0 && <DropdownMenuItem disabled>No hay datos de uso.</DropdownMenuItem>}
            </DropdownMenuContent>
          </DropdownMenu>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Card className="cursor-pointer hover:bg-muted/50">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Stock Bajo</CardTitle>
                        <AlertTriangle className="h-4 w-4 text-yellow-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold truncate">
                            {lowStockFilaments.length > 0 ? `${lowStockFilaments[0].brand} ${lowStockFilaments[0].color}` : '¡Todo en orden!'}
                        </div>
                        <p className="text-xs text-muted-foreground">
                            {lowStockFilaments.length > 0 ? `Hay ${lowStockFilaments.length} filamentos bajos de stock` : `No hay filamentos por debajo del umbral.`}
                        </p>
                    </CardContent>
                </Card>
            </DropdownMenuTrigger>
             <DropdownMenuContent className="w-64">
                {lowStockFilaments.map((filament) => (
                    <DropdownMenuItem key={filament.id} className="flex justify-between">
                       <span>{filament.brand} {filament.color}</span>
                       <Badge variant="destructive">{filament.quantity} bobinas</Badge>
                    </DropdownMenuItem>
                ))}
                {lowStockFilaments.length === 0 && <DropdownMenuItem disabled>No hay filamentos con stock bajo.</DropdownMenuItem>}
            </DropdownMenuContent>
          </DropdownMenu>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pedido Urgente</CardTitle>
              <GanttChartSquare className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold truncate">{summaryStats.urgentOrder?.client || 'Ninguno'}</div>
              <p className="text-xs text-muted-foreground truncate">{summaryStats.urgentOrder?.description || 'No hay pedidos urgentes.'}</p>
            </CardContent>
          </Card>
        </div>
        <div>
            <Card>
                <CardHeader>
                    <CardTitle>Uso de Filamentos por Tipo</CardTitle>
                    <CardDescription>Cantidad de pedidos por cada tipo de material de filamento.</CardDescription>
                </CardHeader>
                <CardContent>
                    <ChartContainer config={chartConfig} className="h-[250px] w-full">
                        <BarChart accessibilityLayer data={filamentUsageData}>
                            <XAxis
                                dataKey="name"
                                tickLine={false}
                                tickMargin={10}
                                axisLine={false}
                                tickFormatter={(value) => value.slice(0, 3)}
                            />
                            <YAxis />
                            <Tooltip
                                cursor={false}
                                content={<ChartTooltipContent indicator="dot" />}
                            />
                            <Legend />
                            <Bar dataKey="Pedidos" fill="var(--color-Pedidos)" radius={4} />
                        </BarChart>
                    </ChartContainer>
                </CardContent>
            </Card>
        </div>
      </div>
    </AppShellDashboard>
  );
}
