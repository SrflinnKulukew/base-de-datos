
"use client";

import { useState, useMemo, useRef } from 'react';
import type { Transaction } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Button } from '../ui/button';
import { ArrowUpRight, ArrowDownRight, DollarSign } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { Badge } from '../ui/badge';
import { cn } from '@/lib/utils';

interface MonthlySummaryProps {
  transactions: Transaction[];
}

const months = [
  { value: 0, label: 'Enero' }, { value: 1, label: 'Febrero' }, { value: 2, label: 'Marzo' },
  { value: 3, label: 'Abril' }, { value: 4, label: 'Mayo' }, { value: 5, label: 'Junio' },
  { value: 6, label: 'Julio' }, { value: 7, label: 'Agosto' }, { value: 8, label: 'Septiembre' },
  { value: 9, label: 'Octubre' }, { value: 10, label: 'Noviembre' }, { value: 11, label: 'Diciembre' }
];

const getYears = () => {
  const currentYear = new Date().getFullYear();
  const years = [];
  for (let i = currentYear; i >= currentYear - 5; i--) {
    years.push(i);
  }
  return years;
};

export function MonthlySummary({ transactions }: MonthlySummaryProps) {
  const currentMonth = new Date().getMonth();
  const currentYear = new Date().getFullYear();

  const [selectedMonth, setSelectedMonth] = useState<number>(currentMonth);
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const years = getYears();
  

  const summaryData = useMemo(() => {
    const filteredTransactions = transactions.filter(t => {
      const tDate = new Date(t.date);
      return tDate.getMonth() === selectedMonth && tDate.getFullYear() === selectedYear;
    });

    const income = filteredTransactions
      .filter(t => t.type === 'ingreso')
      .reduce((acc, t) => acc + t.amount, 0);

    const expenses = filteredTransactions
      .filter(t => t.type === 'egreso')
      .reduce((acc, t) => acc + t.amount, 0);

    const balance = income - expenses;

    return { transactions: filteredTransactions, income, expenses, balance };
  }, [transactions, selectedMonth, selectedYear]);

  return (
    <div>
        <Card className="mb-6">
            <CardHeader>
                <div>
                    <CardTitle>Filtro del Informe</CardTitle>
                    <CardDescription>Selecciona el mes y el año para generar el resumen.</CardDescription>
                </div>
            </CardHeader>
            <CardContent className="flex gap-4">
                <Select value={String(selectedMonth)} onValueChange={(val) => setSelectedMonth(Number(val))}>
                    <SelectTrigger className="w-[180px]">
                        <SelectValue placeholder="Seleccionar mes" />
                    </SelectTrigger>
                    <SelectContent>
                        {months.map(m => <SelectItem key={m.value} value={String(m.value)}>{m.label}</SelectItem>)}
                    </SelectContent>
                </Select>
                <Select value={String(selectedYear)} onValueChange={(val) => setSelectedYear(Number(val))}>
                    <SelectTrigger className="w-[180px]">
                        <SelectValue placeholder="Seleccionar año" />
                    </SelectTrigger>
                    <SelectContent>
                        {years.map(y => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}
                    </SelectContent>
                </Select>
            </CardContent>
        </Card>

        <div className="p-4">
             <div className="text-center mb-8 hidden print:block">
                <h1 className="text-2xl font-bold">Informe Contable Mensual</h1>
                <p className="text-lg">{months.find(m => m.value === selectedMonth)?.label} {selectedYear}</p>
             </div>
            <div className="grid gap-6 md:grid-cols-3 mb-6">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Ingresos Totales</CardTitle>
                        <ArrowUpRight className="h-4 w-4 text-green-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-green-500">${summaryData.income.toFixed(2)}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Egresos Totales</CardTitle>
                        <ArrowDownRight className="h-4 w-4 text-red-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-red-500">${summaryData.expenses.toFixed(2)}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Saldo Neto</CardTitle>
                        <DollarSign className={`h-4 w-4 ${summaryData.balance >= 0 ? 'text-green-500' : 'text-red-500'}`} />
                    </CardHeader>
                    <CardContent>
                        <div className={`text-2xl font-bold ${summaryData.balance >= 0 ? 'text-green-500' : 'text-red-500'}`}>${summaryData.balance.toFixed(2)}</div>
                    </CardContent>
                </Card>
            </div>
            
             <div className="rounded-lg border bg-card text-card-foreground shadow-sm">
                 <Table>
                    <TableHeader>
                        <TableRow>
                        <TableHead>Fecha</TableHead>
                        <TableHead>Cliente/Proveedor</TableHead>
                        <TableHead>Descripción</TableHead>
                        <TableHead>Categoría</TableHead>
                        <TableHead>Tipo</TableHead>
                        <TableHead className="text-right">Monto</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {summaryData.transactions.length > 0 ? summaryData.transactions.map((transaction) => (
                        <TableRow key={transaction.id}>
                            <TableCell>{new Date(transaction.date).toLocaleDateString()}</TableCell>
                            <TableCell className="font-medium">{transaction.client}</TableCell>
                            <TableCell>{transaction.description}</TableCell>
                             <TableCell>
                                <Badge variant="secondary">{transaction.category}</Badge>
                            </TableCell>
                            <TableCell>
                            <Badge variant={transaction.type === 'ingreso' ? 'default' : 'destructive'} className={cn(transaction.type === 'ingreso' ? 'bg-green-500' : 'bg-red-500', 'text-white print:bg-transparent print:text-black')}>
                                {transaction.type}
                            </Badge>
                            </TableCell>
                            <TableCell className={cn(
                                "text-right font-semibold",
                                transaction.type === 'ingreso' ? 'text-green-600' : 'text-red-600',
                                'print:text-black'
                            )}>
                            {transaction.type === 'ingreso' ? '+' : '-'}${transaction.amount.toFixed(2)}
                            </TableCell>
                        </TableRow>
                        )) : (
                            <TableRow>
                                <TableCell colSpan={6} className="text-center h-24">No hay transacciones para el período seleccionado.</TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>
        </div>
    </div>
  );
}
