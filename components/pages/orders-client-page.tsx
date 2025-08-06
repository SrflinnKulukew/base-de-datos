
"use client";

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, addDoc, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { AppShellOrders } from '@/components/app-shell-orders';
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
  DialogClose,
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
import { MoreHorizontal, PlusCircle, PrinterIcon, Mail, Phone, Instagram, Box, Trash2 } from 'lucide-react';
import type { Order, Client, OrderStatus, OrderPriority, Filament, Model } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { useSettings } from '@/hooks/use-settings';
import { Combobox } from '../ui/combobox';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { MultiSelectCombobox } from '../ui/multi-select-combobox';
import { ScrollArea } from '../ui/scroll-area';


const statusColors: Record<OrderStatus, string> = {
  Entregado: 'bg-green-500 hover:bg-green-500/90',
  Listo: 'bg-blue-500 hover:bg-blue-500/90',
  Correcciones: 'bg-yellow-500 hover:bg-yellow-500/90 text-black',
  'En producción': 'bg-indigo-500 hover:bg-indigo-500/90',
  'En diseño': 'bg-purple-500 hover:bg-purple-500/90',
  'En espera': 'bg-gray-500 hover:bg-gray-500/90',
  Presupuesto: 'bg-orange-500 hover:bg-orange-500/90',
  Garantía: 'bg-pink-500 hover:bg-pink-500/90',
  Atrasado: 'bg-red-500 hover:bg-red-500/90',
  Prototipado: 'bg-cyan-500 hover:bg-cyan-500/90',
};

const priorityColors: Record<OrderPriority, string> = {
  Baja: 'bg-gray-400',
  Media: 'bg-yellow-600',
  Alta: 'bg-red-600',
};

type OrderFormData = Omit<Order, 'id' | 'requestDate' | 'responsible'>;

type InvoiceItem = {
    id: string;
    description: string;
    amount: number;
};

const defaultOrder: OrderFormData = {
    client: '',
    description: '',
    deadline: '',
    status: 'Presupuesto',
    priority: 'Media',
    amount: 0,
    observations: '',
    filamentIds: [],
    modelId: '',
};

export default function OrdersClientPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [filaments, setFilaments] = useState<Filament[]>([]);
  const [models, setModels] = useState<Model[]>([]);
  const [isOrderDialogOpen, setIsOrderDialogOpen] = useState(false);
  const [isInvoiceDialogOpen, setIsInvoiceDialogOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [orderFormData, setOrderFormData] = useState<OrderFormData>(defaultOrder);
  const { logoUrl, logoSize, invoiceTheme, gmail, instagram, phone } = useSettings();
  const [invoiceItems, setInvoiceItems] = useState<InvoiceItem[]>([]);

  const { toast } = useToast();

 useEffect(() => {
    const unsubscribeOrders = onSnapshot(collection(db, 'orders'), (snapshot) => {
        const ordersData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Order));
        setOrders(ordersData.sort((a, b) => new Date(b.requestDate).getTime() - new Date(a.requestDate).getTime()));
    });

    const unsubscribeClients = onSnapshot(collection(db, 'clients'), (snapshot) => {
        const clientsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Client));
        setClients(clientsData);
    });

    const unsubscribeFilaments = onSnapshot(collection(db, 'filaments'), (snapshot) => {
        const filamentsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Filament));
        setFilaments(filamentsData);
    });

    const unsubscribeModels = onSnapshot(collection(db, 'models'), (snapshot) => {
        const modelsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Model));
        setModels(modelsData);
    });

    return () => {
        unsubscribeOrders();
        unsubscribeClients();
        unsubscribeFilaments();
        unsubscribeModels();
    };
  }, []);

  const handlePrint = () => {
    const invoiceElement = document.getElementById('invoice-content');
    if (invoiceElement) {
        html2canvas(invoiceElement, {
            scale: 2,
            useCORS: true,
            logging: true,
            allowTaint: true,
            backgroundColor: invoiceTheme === 'dark' ? '#0f172a' : '#ffffff',
            onclone: (document) => {
                const clonedElement = document.getElementById('invoice-content');
                if (clonedElement) {
                    clonedElement.classList.remove('dark', 'light');
                    clonedElement.classList.add('light'); // Always use light theme for PDF
                    const termsElement = clonedElement.querySelector('#invoice-terms');
                    if(termsElement) {
                        termsElement.classList.remove('hidden');
                        termsElement.classList.add('print:block');
                    }
                }
            }
        }).then(canvas => {
            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF('p', 'mm', 'a4');
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
            
            const pageHeight = pdf.internal.pageSize.getHeight();
            let heightLeft = pdfHeight;
            let position = 0;

            pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, pdfHeight);
            heightLeft -= pageHeight;

            while (heightLeft > 0) {
              position = heightLeft - pdfHeight;
              pdf.addPage();
              pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, pdfHeight);
              heightLeft -= pageHeight;
            }

            pdf.save(`detalle-${selectedOrder?.id.substring(0, 8)}.pdf`);
        });
    }
  };
  
  const openInvoiceDialog = (order: Order) => {
    setSelectedOrder(order);
    setInvoiceItems([{
        id: `item-${Date.now()}`,
        description: `Servicio de Impresión 3D: ${order.description}`,
        amount: order.amount
    }]);
    setIsInvoiceDialogOpen(true);
  };
  
  const handleInvoiceItemChange = (index: number, field: 'description' | 'amount', value: string | number) => {
    const newItems = [...invoiceItems];
    const itemValue = field === 'amount' ? (typeof value === 'string' ? parseFloat(value) || 0 : value) : value;
    newItems[index] = { ...newItems[index], [field]: itemValue };
    setInvoiceItems(newItems);
  };

  const addInvoiceItem = () => {
      setInvoiceItems([...invoiceItems, { id: `item-${Date.now()}`, description: '', amount: 0 }]);
  };

  const removeInvoiceItem = (index: number) => {
      const newItems = invoiceItems.filter((_, i) => i !== index);
      setInvoiceItems(newItems);
  };

  const invoiceTotal = useMemo(() => {
    return invoiceItems.reduce((total, item) => total + item.amount, 0);
  }, [invoiceItems]);

  const closeOrderDialog = () => {
    setIsOrderDialogOpen(false);
    setSelectedOrder(null);
    setOrderFormData(defaultOrder);
  };

  const openOrderDialog = (order: Order | null = null) => {
    setSelectedOrder(order);
    setOrderFormData(order ? {
      client: order.client,
      description: order.description,
      deadline: order.deadline,
      status: order.status,
      priority: order.priority,
      amount: order.amount,
      observations: order.observations || '',
      filamentIds: order.filamentIds || [],
      modelId: order.modelId || '',
    } : defaultOrder);
    setIsOrderDialogOpen(true);
  };

  const handleFormChange = (field: keyof OrderFormData, value: any) => {
    setOrderFormData(prev => ({...prev, [field]: value === 'none' ? '' : value}));
  };

  const handleSaveOrder = async () => {
    if (!orderFormData.client || !orderFormData.description || !orderFormData.amount) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Cliente, descripción y monto son campos requeridos.",
      });
      return;
    }

    try {
        const clientName = orderFormData.client.trim();
        const clientExists = clients.some(c => c.name.toLowerCase() === clientName.toLowerCase());
        if (!clientExists) {
            await addDoc(collection(db, 'clients'), { name: clientName });
        }

        const orderDataToSave = {
            ...orderFormData,
            amount: Number(orderFormData.amount) || 0,
            requestDate: selectedOrder?.requestDate || new Date().toISOString().split('T')[0],
            responsible: selectedOrder?.responsible || 'Jairo',
        };
        
        if (selectedOrder) {
            const orderRef = doc(db, "orders", selectedOrder.id);
            await updateDoc(orderRef, orderDataToSave);
            toast({ title: "Pedido Actualizado", description: "El pedido ha sido actualizado correctamente." });
        } else {
            await addDoc(collection(db, "orders"), orderDataToSave);
            toast({ title: "Pedido Creado", description: "El nuevo pedido ha sido creado." });
        }

        closeOrderDialog();
    } catch(error) {
        console.error("Error saving order: ", error);
        toast({ variant: "destructive", title: "Error", description: "No se pudo guardar el pedido." });
    }
  }


  const handleDeleteOrder = async (orderId: string) => {
      try {
          await deleteDoc(doc(db, "orders", orderId));
          toast({ title: "Pedido Eliminado", description: "El pedido ha sido eliminado." });
      } catch (error) {
          console.error("Error deleting order: ", error);
          toast({ variant: "destructive", title: "Error", description: "No se pudo eliminar el pedido." });
      }
  }

  const getFilamentInfo = (filamentIds?: string[]) => {
    if (!filamentIds || filamentIds.length === 0) return 'N/A';
    return filamentIds.map(id => {
        const filament = filaments.find(f => f.id === id);
        return filament ? `${filament.brand} ${filament.color}` : 'Desconocido';
    }).join(', ');
  }

  const getModelForOrder = (order: Order): Model | undefined => {
    return models.find(m => m.id === order.modelId);
  }

  const clientOptions = clients.map(c => ({ value: c.name, label: c.name }));
  const filamentOptions = filaments.map(f => ({ value: f.id, label: `${f.brand} - ${f.color} (${f.material})`}));
  const modelOptions = models.map(m => ({ value: m.id, label: m.name }));

  return (
    <AppShellOrders title="Pedidos y Presupuestos">
      <div className="flex justify-end mb-4">
        <Button onClick={() => openOrderDialog()}>
          <PlusCircle className="mr-2" />
          Nuevo Pedido
        </Button>
      </div>
      <div className="rounded-lg border bg-card text-card-foreground shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Cliente</TableHead>
              <TableHead className="hidden md:table-cell">Descripción</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="hidden lg:table-cell">Filamento</TableHead>
              <TableHead className="hidden sm:table-cell">Prioridad</TableHead>
              <TableHead className="text-right">Monto</TableHead>
              <TableHead>
                <span className="sr-only">Acciones</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.map((order) => {
              const model = getModelForOrder(order);
              return (
              <TableRow key={order.id}>
                <TableCell className="font-medium flex items-center gap-2">
                    {order.client}
                    {model && (
                        <Link href="/models" passHref>
                            <Button variant="ghost" size="icon" className="h-6 w-6" title={`Ver modelo: ${model.name}`}>
                                <Box className="h-4 w-4 text-muted-foreground hover:text-primary" />
                            </Button>
                        </Link>
                    )}
                </TableCell>
                <TableCell className="hidden md:table-cell max-w-xs truncate">
                  {order.description}
                </TableCell>
                <TableCell>
                  <Badge className={cn('text-white', statusColors[order.status])}>
                    {order.status}
                  </Badge>
                </TableCell>
                <TableCell className="hidden lg:table-cell">{getFilamentInfo(order.filamentIds)}</TableCell>
                <TableCell className="hidden sm:table-cell">
                  <Badge variant="secondary" className={cn('text-white', priorityColors[order.priority])}>
                    {order.priority}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">${order.amount.toFixed(2)}</TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-9 w-9">
                        <span className="sr-only">Abrir menú</span>
                        <MoreHorizontal className="h-5 w-5" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => openOrderDialog(order)}>Editar</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => openInvoiceDialog(order)}>
                        Imprimir Detalle
                      </DropdownMenuItem>
                      <DropdownMenuItem className="text-destructive" onClick={() => handleDeleteOrder(order.id)}>Eliminar</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            )})}
          </TableBody>
        </Table>
      </div>

       <Dialog open={isOrderDialogOpen} onOpenChange={(open) => !open && closeOrderDialog()}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] flex flex-col">
            <DialogHeader>
              <DialogTitle>{selectedOrder ? 'Editar Pedido' : 'Crear Nuevo Pedido'}</DialogTitle>
            </DialogHeader>
            <ScrollArea className="flex-grow pr-6 -mr-6">
                <div className="grid gap-4 py-4">
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="client" className="text-right">
                      Cliente
                    </Label>
                    <Combobox
                          options={clientOptions}
                          value={orderFormData.client}
                          onChange={(value) => handleFormChange('client', value)}
                          placeholder="Seleccionar o crear cliente"
                          searchPlaceholder="Buscar o crear..."
                          noResultsText="Crear nuevo cliente"
                          className="col-span-3"
                      />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="description" className="text-right">
                      Descripción
                    </Label>
                    <Textarea id="description" value={orderFormData.description} onChange={(e) => handleFormChange('description', e.target.value)} className="col-span-3" />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="status" className="text-right">
                      Estado
                    </Label>
                    <Select value={orderFormData.status} onValueChange={(value) => handleFormChange('status', value as OrderStatus)}>
                      <SelectTrigger className="col-span-3">
                        <SelectValue placeholder="Seleccionar estado" />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.keys(statusColors).map((status) => (
                          <SelectItem key={status} value={status}>
                            {status}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="priority" className="text-right">
                      Prioridad
                    </Label>
                    <Select value={orderFormData.priority} onValueChange={(value) => handleFormChange('priority', value as OrderPriority)}>
                      <SelectTrigger className="col-span-3">
                        <SelectValue placeholder="Seleccionar prioridad" />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.keys(priorityColors).map((priority) => (
                          <SelectItem key={priority} value={priority}>
                            {priority}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="model" className="text-right">
                      Modelo 3D
                    </Label>
                    <Select value={orderFormData.modelId || 'none'} onValueChange={(value) => handleFormChange('modelId', value)}>
                      <SelectTrigger className="col-span-3">
                        <SelectValue placeholder="Seleccionar modelo (Opcional)" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Ninguno</SelectItem>
                        {modelOptions.map((model) => (
                          <SelectItem key={model.value} value={model.value}>
                            {model.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="filament" className="text-right">
                      Filamento(s)
                    </Label>
                    <MultiSelectCombobox
                          options={filamentOptions}
                          selected={orderFormData.filamentIds || []}
                          onChange={(selected) => handleFormChange('filamentIds', selected)}
                          placeholder="Seleccionar filamentos"
                          searchPlaceholder="Buscar filamento..."
                          noResultsText="No se encontraron filamentos."
                          className="col-span-3"
                      />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="amount" className="text-right">
                      Monto
                    </Label>
                    <Input id="amount" type="number" value={orderFormData.amount || ''} onChange={(e) => handleFormChange('amount', parseFloat(e.target.value) || 0)} className="col-span-3" />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="deadline" className="text-right">
                      Fecha Límite
                    </Label>
                    <Input id="deadline" type="date" value={orderFormData.deadline} onChange={(e) => handleFormChange('deadline', e.target.value)} className="col-span-3" />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="observations" className="text-right">
                      Observaciones
                    </Label>
                    <Textarea id="observations" value={orderFormData.observations} onChange={(e) => handleFormChange('observations', e.target.value)} className="col-span-3" />
                  </div>
                </div>
            </ScrollArea>
          <DialogFooter className="mt-auto pt-4 border-t">
            <Button variant="outline" onClick={closeOrderDialog}>Cancelar</Button>
            <Button onClick={handleSaveOrder}>Guardar Pedido</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      <Dialog open={isInvoiceDialogOpen} onOpenChange={setIsInvoiceDialogOpen}>
        <DialogContent className="sm:max-w-4xl flex flex-col max-h-[90vh]">
            <DialogHeader>
                <DialogTitle>Generar Detalle de Pedido</DialogTitle>
                <DialogDescription>Añade o edita los items que aparecerán en el detalle final.</DialogDescription>
            </DialogHeader>
            <div className="flex-grow overflow-y-auto -mx-6 px-6">
                 <div className="space-y-4 py-4">
                    {invoiceItems.map((item, index) => (
                        <div key={item.id} className="flex items-end gap-2 p-2 rounded-md border">
                            <div className="flex-grow grid gap-1.5">
                                <Label htmlFor={`desc-${item.id}`}>Descripción</Label>
                                <Textarea 
                                    id={`desc-${item.id}`} 
                                    value={item.description} 
                                    onChange={(e) => handleInvoiceItemChange(index, 'description', e.target.value)}
                                    rows={2}
                                />
                            </div>
                            <div className="grid gap-1.5">
                                <Label htmlFor={`amount-${item.id}`}>Monto</Label>
                                <Input 
                                    id={`amount-${item.id}`} 
                                    type="number" 
                                    value={item.amount}
                                    onChange={(e) => handleInvoiceItemChange(index, 'amount', e.target.value)}
                                    className="w-32"
                                />
                            </div>
                            <Button variant="ghost" size="icon" onClick={() => removeInvoiceItem(index)} disabled={invoiceItems.length <= 1}>
                                <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                        </div>
                    ))}
                </div>
                 <Button variant="outline" onClick={addInvoiceItem} className="w-full mt-4">
                    <PlusCircle className="mr-2 h-4 w-4" />
                    Añadir Item
                </Button>

                <div className="p-1 mt-4">
                    <div id="invoice-content" className={cn("p-8 rounded-lg border", invoiceTheme === 'dark' ? 'dark bg-slate-900 text-slate-50' : 'light bg-white text-slate-900')} style={{ fontSize: '14px' }}>
                        <DialogHeader>
                            <div className="flex justify-between items-start">
                                <div>
                                    <DialogTitle className="text-3xl font-bold">Detalle #{selectedOrder?.id.substring(0, 8)}</DialogTitle>
                                    <DialogDescription>
                                    Fecha: {new Date().toLocaleDateString()}
                                    </DialogDescription>
                                </div>
                                {logoUrl && (
                                    <img 
                                        src={logoUrl} 
                                        alt="Logo" 
                                        className="w-auto"
                                        style={{ height: `${logoSize}px` }}
                                    />
                                )}
                            </div>
                        </DialogHeader>
                        <div className="py-6 space-y-8">
                            <div className="grid grid-cols-2 gap-8">
                                <div>
                                    <h3 className="font-semibold text-lg">Detalle a:</h3>
                                    <p className="text-muted-foreground">{selectedOrder?.client}</p>
                                </div>
                                <div className='text-right'>
                                    <h3 className="font-semibold text-lg">Contacto</h3>
                                    <div className="text-muted-foreground space-y-1">
                                        {gmail && <p className='flex items-center justify-end gap-2'><Mail className="w-4 h-4"/>{gmail}</p>}
                                        {instagram && <p className='flex items-center justify-end gap-2'><Instagram className="w-4 h-4"/>{instagram}</p>}
                                        {phone && <p className='flex items-center justify-end gap-2'><Phone className="w-4 h-4"/>{phone}</p>}
                                    </div>
                                </div>
                            </div>
                            <div className="border rounded-lg overflow-hidden">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Descripción</TableHead>
                                            <TableHead className="text-right">Monto</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {invoiceItems.map(item => (
                                            <TableRow key={item.id}>
                                                <TableCell className="font-medium">{item.description}</TableCell>
                                                <TableCell className="text-right font-medium">${item.amount.toFixed(2)}</TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>
                            <div className="flex justify-end">
                                <div className="w-full max-w-sm space-y-2">
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">Subtotal</span>
                                        <span>${invoiceTotal.toFixed(2)}</span>
                                    </div>
                                    <div className="flex justify-between font-bold text-xl">
                                        <span>Total</span>
                                        <span>${invoiceTotal.toFixed(2)}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div id="invoice-terms" className="hidden pt-8 text-xs page-break-before">
                            <h3 className="font-bold text-center mb-4 text-lg">Términos y Condiciones</h3>
                            <ol className="list-decimal list-inside space-y-2">
                                <li>
                                    <span className="font-bold mr-1">Producción personalizada:</span>
                                    Todos los productos impresos en 3D son personalizados y fabricados a pedido según los requerimientos del cliente. Por este motivo, no se aceptan devoluciones una vez iniciado el proceso de impresión.
                                </li>
                                <li>
                                    <span className="font-bold mr-1">Diseños provistos por el cliente:</span>
                                    El cliente es responsable de asegurar que los archivos STL u otros formatos entregados estén listos para imprimir. No nos responsabilizamos por errores en diseños provistos por el cliente (medidas incorrectas, fallas de diseño, etc.).
                                </li>
                                <li>
                                    <span className="font-bold mr-1">Modificaciones y pruebas:</span>
                                    Cualquier cambio solicitado después del inicio del trabajo podrá generar costos adicionales y reprogramación de la entrega. En caso de necesitar prototipos o piezas de prueba, se presupuestarán por separado.
                                </li>
                                <li>
                                    <span className="font-bold mr-1">Tolerancia de impresión:</span>
                                    La impresión 3D puede presentar pequeñas variaciones en medidas, texturas o acabados debido a las características propias del proceso. Se acepta una tolerancia de hasta ±0.5 mm dependiendo del material y tecnología utilizada.
                                </li>
                                <li>
                                    <span className="font-bold mr-1">Tiempo de entrega:</span>
                                    El plazo estimado de entrega se informa al momento de confirmar el pedido. Este plazo puede variar según la complejidad del modelo, demanda del taller o inconvenientes técnicos. Siempre se buscará informar al cliente en caso de demoras.
                                </li>
                                <li>
                                    <span className="font-bold mr-1">Formas de pago:</span>
                                    El trabajo se inicia con una seña del 50% del total. El saldo debe abonarse al momento de la entrega. Los precios no incluyen IVA, salvo que se indique lo contrario.
                                </li>
                                <li>
                                    <span className="font-bold mr-1">Garantía:</span>
                                    Solo se garantiza la reposición de piezas con fallas atribuibles a defectos en el proceso de impresión (por ejemplo, capas despegadas, mala adhesión, etc.). No cubre roturas por mal uso o exigencias mecánicas fuera de lo previsto.
                                </li>
                                <li>
                                    <span className="font-bold mr-1">Uso de imágenes y modelos:</span>
                                    Salvo indicación expresa del cliente, el negocio se reserva el derecho a tomar fotografías de los trabajos realizados y compartirlas en redes sociales o como parte de su portafolio.
                                </li>
                            </ol>
                        </div>
                    </div>
                </div>
            </div>
            <DialogFooter className="mt-auto shrink-0 pt-4 border-t -mx-6 px-6 pb-6">
            <DialogClose asChild>
              <Button variant="outline">Cerrar</Button>
            </DialogClose>
            <Button onClick={handlePrint}>
              <PrinterIcon className="mr-2 h-4 w-4" /> Imprimir
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShellOrders>
  );
}
