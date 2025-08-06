
"use client";

import { useState, useEffect, useMemo } from 'react';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, addDoc, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { AppShellAccounting } from '@/components/app-shell-accounting';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { MoreHorizontal, PlusCircle } from 'lucide-react';
import type { Transaction, Client, TransactionCategory, PaymentMethod, TransactionType } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useToast } from "@/hooks/use-toast"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../ui/dropdown-menu';
import { Combobox } from '../ui/combobox';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { MonthlySummary } from './accounting-monthly-summary';

type TransactionFormData = Omit<Transaction, 'id'>;

const defaultTransaction: TransactionFormData = {
    client: '',
    description: '',
    type: '' as TransactionType | '',
    amount: 0,
    category: '' as TransactionCategory | '',
    paymentMethod: '' as PaymentMethod | '',
    observations: '',
    date: new Date().toISOString().split('T')[0],
};

export default function AccountingClientPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [transactionFormData, setTransactionFormData] = useState<TransactionFormData>(defaultTransaction);
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);

  const { toast } = useToast()

  useEffect(() => {
    const unsubscribeTransactions = onSnapshot(collection(db, 'transactions'), (snapshot) => {
        const transactionsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Transaction));
        setTransactions(transactionsData.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
    });

    const unsubscribeClients = onSnapshot(collection(db, 'clients'), (snapshot) => {
        const clientsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Client));
        setClients(clientsData);
    });

    return () => {
        unsubscribeTransactions();
        unsubscribeClients();
    };
  }, []);

  const handleSaveTransaction = async () => {
    const { client, description, type, amount, category, paymentMethod } = transactionFormData;
    if (!client || !description || !type || !amount || !category || !paymentMethod) {
      toast({
        variant: "destructive",
        title: "Campos Incompletos",
        description: "Por favor, completa todos los campos requeridos.",
      });
      return;
    }

    const clientName = client.trim();
    const clientExists = clients.some(c => c.name.toLowerCase() === clientName.toLowerCase());
    if (!clientExists) {
        try {
            await addDoc(collection(db, 'clients'), { name: clientName });
        } catch (error) {
            console.error("Error adding new client: ", error);
            toast({ variant: "destructive", title: "Error", description: "No se pudo crear el nuevo cliente." });
            return;
        }
    }

    const { id, ...dataToSave } = {
        ...transactionFormData,
        id: selectedTransaction?.id || '',
        client: clientName,
        type: transactionFormData.type as TransactionType,
        category: transactionFormData.category as TransactionCategory,
        paymentMethod: transactionFormData.paymentMethod as PaymentMethod,
        amount: Number(transactionFormData.amount) || 0,
    };

    if (selectedTransaction) {
      try {
        const transactionRef = doc(db, "transactions", selectedTransaction.id);
        await updateDoc(transactionRef, dataToSave);
        toast({ title: "Transacción Actualizada", description: "La transacción ha sido actualizada correctamente." });
      } catch (error) {
        console.error("Error updating transaction: ", error);
        toast({ variant: "destructive", title: "Error", description: "No se pudo actualizar la transacción." });
      }
    } else {
      try {
        await addDoc(collection(db, "transactions"), dataToSave);
        toast({ title: "Transacción Guardada", description: "La nueva transacción ha sido añadida con éxito." });
      } catch (error) {
        console.error("Error adding transaction: ", error);
        toast({ variant: "destructive", title: "Error", description: "No se pudo guardar la transacción." });
      }
    }

    setIsDialogOpen(false);
    setTransactionFormData(defaultTransaction);
    setSelectedTransaction(null);
  };

  const handleOpenDialog = (transaction: Transaction | null = null) => {
    if (transaction) {
      setSelectedTransaction(transaction);
      setTransactionFormData({
        client: transaction.client,
        description: transaction.description,
        type: transaction.type,
        amount: transaction.amount,
        category: transaction.category,
        paymentMethod: transaction.paymentMethod,
        observations: transaction.observations || '',
        date: transaction.date,
      });
    } else {
      setSelectedTransaction(null);
      setTransactionFormData(defaultTransaction);
    }
    setIsDialogOpen(true);
  }
  
  const handleFormChange = (field: keyof TransactionFormData, value: any) => {
    setTransactionFormData(prev => ({...prev, [field]: value}));
  };

  const handleDeleteTransaction = async (transactionId: string) => {
    try {
        await deleteDoc(doc(db, "transactions", transactionId));
        toast({
            title: "Transacción Eliminada",
            description: "La transacción ha sido eliminada con éxito.",
        });
    } catch(error) {
        console.error("Error deleting transaction: ", error);
        toast({ variant: "destructive", title: "Error", description: "No se pudo eliminar la transacción." });
    }
  };

  const transactionCategories: TransactionCategory[] = ['Venta', 'Seña', 'Pendiente', 'Servicios', 'Alquiler', 'Insumos', 'Filamento', 'Garantía'];
  const paymentMethods: PaymentMethod[] = ['Crédito', 'Debito', 'Transferencia', 'Efectivo'];
  
  const clientOptions = useMemo(() => {
    return clients.map(c => ({ value: c.name, label: c.name }));
  }, [clients]);

  return (
    <AppShellAccounting title="Sistema Contable">
        <Tabs defaultValue="transactions">
            <div className="flex justify-between items-center mb-4">
                <TabsList>
                    <TabsTrigger value="transactions">Transacciones</TabsTrigger>
                    <TabsTrigger value="summary">Resumen Mensual</TabsTrigger>
                </TabsList>
                 <Button onClick={() => handleOpenDialog()}>
                    <PlusCircle className="mr-2" />
                    Nueva Transacción
                </Button>
            </div>
            <TabsContent value="transactions">
                <div className="rounded-lg border bg-card text-card-foreground shadow-sm">
                    <Table>
                    <TableHeader>
                        <TableRow>
                        <TableHead>Cliente</TableHead>
                        <TableHead>Fecha</TableHead>
                        <TableHead>Descripción</TableHead>
                        <TableHead>Tipo</TableHead>
                        <TableHead>Categoría</TableHead>
                        <TableHead>Método de Pago</TableHead>
                        <TableHead className="text-right">Monto</TableHead>
                        <TableHead><span className="sr-only">Acciones</span></TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {transactions.map((transaction) => (
                        <TableRow key={transaction.id}>
                            <TableCell className="font-medium">{transaction.client}</TableCell>
                            <TableCell>{new Date(transaction.date).toLocaleDateString()}</TableCell>
                            <TableCell>{transaction.description}</TableCell>
                            <TableCell>
                            <Badge variant={transaction.type === 'ingreso' ? 'default' : 'destructive'} className={cn(transaction.type === 'ingreso' ? 'bg-green-500' : 'bg-red-500', 'text-white')}>
                                {transaction.type}
                            </Badge>
                            </TableCell>
                            <TableCell>
                            <Badge variant="secondary">{transaction.category}</Badge>
                            </TableCell>
                            <TableCell>{transaction.paymentMethod}</TableCell>
                            <TableCell className={cn(
                            "text-right font-semibold",
                            transaction.type === 'ingreso' ? 'text-green-600' : 'text-red-600'
                            )}>
                            {transaction.type === 'ingreso' ? '+' : '-'}${transaction.amount.toFixed(2)}
                            </TableCell>
                            <TableCell>
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild><Button variant="ghost" className="h-8 w-8 p-0"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                                    <DropdownMenuContent>
                                        <DropdownMenuItem onClick={() => handleOpenDialog(transaction)}>Editar</DropdownMenuItem>
                                        <DropdownMenuItem onClick={() => handleDeleteTransaction(transaction.id)} className='text-destructive'>Eliminar</DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </TableCell>
                        </TableRow>
                        ))}
                    </TableBody>
                    </Table>
                </div>
            </TabsContent>
            <TabsContent value="summary">
                <MonthlySummary transactions={transactions} />
            </TabsContent>
        </Tabs>
      

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{selectedTransaction ? 'Editar Transacción' : 'Nueva Transacción'}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="date" className="text-right">Fecha</Label>
              <Input id="date" type="date" value={transactionFormData.date} onChange={(e) => handleFormChange('date', e.target.value)} className="col-span-3" />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="description" className="text-right">Descripción</Label>
              <Textarea id="description" value={transactionFormData.description} onChange={(e) => handleFormChange('description', e.target.value)} className="col-span-3" />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
                 <Label htmlFor="category" className="text-right">Categoría</Label>
                 <Select value={transactionFormData.category} onValueChange={(value) => handleFormChange('category', value as TransactionCategory)}>
                    <SelectTrigger className="col-span-3">
                        <SelectValue placeholder="Seleccionar categoría" />
                    </SelectTrigger>
                    <SelectContent>
                        {transactionCategories.map((cat) => <SelectItem key={cat} value={cat}>{cat}</SelectItem>)}
                    </SelectContent>
                </Select>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="type" className="text-right">Tipo</Label>
              <Select value={transactionFormData.type} onValueChange={(value) => handleFormChange('type', value as TransactionType)}>
                <SelectTrigger className="col-span-3">
                    <SelectValue placeholder="Ingreso / Egreso" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="ingreso">Ingreso</SelectItem>
                    <SelectItem value="egreso">Egreso</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="amount" className="text-right">Monto</Label>
              <Input id="amount" type="number" value={transactionFormData.amount || ''} onChange={(e) => handleFormChange('amount', parseFloat(e.target.value) || 0)} className="col-span-3" />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="paymentMethod" className="text-right">Método de Pago</Label>
              <Select value={transactionFormData.paymentMethod} onValueChange={(value) => handleFormChange('paymentMethod', value as PaymentMethod)}>
                <SelectTrigger className="col-span-3">
                    <SelectValue placeholder="Seleccionar método" />
                </SelectTrigger>
                <SelectContent>
                    {paymentMethods.map(pm => <SelectItem key={pm} value={pm}>{pm}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
             <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="client" className="text-right">
                    Cliente/Proveedor
                </Label>
                 <Combobox
                    options={clientOptions}
                    value={transactionFormData.client}
                    onChange={(value) => handleFormChange('client', value)}
                    placeholder="Seleccionar o crear"
                    searchPlaceholder="Buscar o crear..."
                    noResultsText="Crear nuevo"
                    className="col-span-3"
                />
            </div>
             <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="observations" className="text-right">Observaciones</Label>
              <Textarea id="observations" value={transactionFormData.observations} onChange={(e) => handleFormChange('observations', e.target.value)} className="col-span-3" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Cancelar</Button>
            <Button onClick={handleSaveTransaction}>Guardar Transacción</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShellAccounting>
  );
}

    