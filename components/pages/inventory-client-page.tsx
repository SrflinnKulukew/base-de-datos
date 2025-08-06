
"use client";

import { useState, useMemo, useEffect } from 'react';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, addDoc, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { AppShellInventory } from '@/components/app-shell-inventory';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { PlusCircle, Edit, Trash2, DollarSign, Loader2, X, Filter, Repeat, ChevronsUpDown } from 'lucide-react';
import type { Filament, Order } from '@/lib/types';
import { Label } from '../ui/label';
import { Input } from '../ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Textarea } from '../ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../ui/dropdown-menu';
import { MoreVertical } from 'lucide-react';
import { Badge } from '../ui/badge';
import { Combobox } from '../ui/combobox';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '../ui/collapsible';

type FilamentFormData = Omit<Filament, 'id'>;

const defaultFilament: FilamentFormData = {
  brand: '',
  color: '',
  material: 'PLA',
  quantity: 0,
  price: 0,
  supplier: '',
  purchaseDate: '',
  observations: '',
};

const materialOptions: Filament['material'][] = ['PLA', 'ABS', 'PETG', 'TPU', 'Otro'];

type SortOption = 
    | 'brand-asc' | 'brand-desc' 
    | 'price-asc' | 'price-desc' 
    | 'material-asc' | 'material-desc'
    | 'quantity-asc' | 'quantity-desc';


export default function InventoryClientPage() {
  const [filaments, setFilaments] = useState<Filament[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [isFilamentDialogOpen, setIsFilamentDialogOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [selectedFilament, setSelectedFilament] = useState<Filament | null>(null);
  const [filamentFormData, setFilamentFormData] = useState<FilamentFormData>(defaultFilament);
  const [brandFilter, setBrandFilter] = useState('');
  const [materialFilter, setMaterialFilter] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('brand-asc');

  const { toast } = useToast();

  useEffect(() => {
    const unsubscribeFilaments = onSnapshot(collection(db, 'filaments'), (snapshot) => {
        const filamentsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Filament));
        setFilaments(filamentsData);
    });

    const unsubscribeOrders = onSnapshot(collection(db, 'orders'), (snapshot) => {
        const ordersData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Order));
        setOrders(ordersData);
    });

    return () => {
        unsubscribeFilaments();
        unsubscribeOrders();
    };
  }, []);

  const handleFormChange = (field: keyof FilamentFormData, value: any) => {
    setFilamentFormData(prev => ({...prev, [field]: value}));
  };
  
  const handleSaveFilament = async () => {
    if (isSaving) return;

    if (!filamentFormData.brand || !filamentFormData.color || !filamentFormData.material) {
        toast({
            variant: "destructive",
            title: "Error",
            description: "Marca, color y material son campos requeridos.",
        });
        return;
    }

    setIsSaving(true);
    try {
        const dataToSave: FilamentFormData = {
            ...filamentFormData,
            price: Number(filamentFormData.price) || 0,
            quantity: Number(filamentFormData.quantity) || 0,
        };

        if (selectedFilament) {
            const filamentRef = doc(db, "filaments", selectedFilament.id);
            await updateDoc(filamentRef, dataToSave);
            toast({ title: "Filamento Actualizado", description: "El filamento ha sido actualizado correctamente." });
        } else {
            await addDoc(collection(db, "filaments"), dataToSave);
            toast({ title: "Filamento Creado", description: "El nuevo filamento ha sido añadido." });
        }
        closeDialog();
    } catch (error) {
        console.error("Error saving filament: ", error);
        const action = selectedFilament ? 'actualizar' : 'añadir';
        toast({ variant: "destructive", title: "Error", description: `No se pudo ${action} el filamento.` });
    } finally {
        setIsSaving(false);
    }
  };

  const openDialog = (filament: Filament | null = null) => {
    setSelectedFilament(filament);
    setFilamentFormData(filament ? {
        brand: filament.brand,
        color: filament.color,
        material: filament.material,
        quantity: filament.quantity,
        price: filament.price,
        supplier: filament.supplier,
        purchaseDate: filament.purchaseDate,
        observations: filament.observations || '',
    } : defaultFilament);
    setIsFilamentDialogOpen(true);
  };
  
  const closeDialog = () => {
    setIsFilamentDialogOpen(false);
    setSelectedFilament(null);
    setFilamentFormData(defaultFilament);
  }

  const handleDelete = async (filamentId: string) => {
    const isFilamentInUse = orders.some(order => order.filamentIds?.includes(filamentId));
    if (isFilamentInUse) {
        toast({
            variant: "destructive",
            title: "Error",
            description: "No se puede eliminar un filamento que está en uso en uno o más pedidos.",
        });
        return;
    }
    
    try {
        await deleteDoc(doc(db, "filaments", filamentId));
        toast({ title: "Filamento Eliminado", description: "El filamento ha sido eliminado del inventario." });
    } catch(error) {
        console.error("Error deleting filament: ", error);
        toast({ variant: "destructive", title: "Error", description: "No se pudo eliminar el filamento." });
    }
  };
  
  const materialColors: Record<Filament['material'], string> = {
    PLA: 'bg-green-500',
    ABS: 'bg-red-500',
    PETG: 'bg-blue-500',
    TPU: 'bg-yellow-500',
    Otro: 'bg-gray-500',
  };

  const { filamentPerformance, filamentUsageCount } = useMemo(() => {
    const performance: Record<string, number> = {};
    const usage: Record<string, number> = {};

    filaments.forEach(f => {
        performance[f.id] = 0;
        usage[f.id] = 0;
    });

    const validStatus: Order['status'][] = ['Entregado', 'Listo', 'En producción'];
    
    orders.forEach(order => {
        if(order.filamentIds) {
            order.filamentIds.forEach(filamentId => {
                if(usage[filamentId] !== undefined) {
                    usage[filamentId]++;
                }
                if(validStatus.includes(order.status) && performance[filamentId] !== undefined) {
                    performance[filamentId] += order.amount / order.filamentIds!.length;
                }
            });
        }
    });

    return { filamentPerformance: performance, filamentUsageCount: usage };
  }, [orders, filaments]);

  const supplierOptions = useMemo(() => {
    const uniqueSuppliers = [...new Set(filaments.map(f => f.supplier).filter(Boolean))];
    return uniqueSuppliers.map(s => ({ value: s, label: s }));
  }, [filaments]);

  const brandOptions = useMemo(() => {
    const brands = [...new Set(filaments.map(f => f.brand))];
    return brands.map(b => ({ value: b, label: b }));
  }, [filaments]);

  const sortedAndFilteredFilaments = useMemo(() => {
    const filtered = filaments.filter(f => {
      const brandMatch = !brandFilter || f.brand === brandFilter;
      const materialMatch = !materialFilter || f.material === materialFilter;
      return brandMatch && materialMatch;
    });

    return filtered.sort((a, b) => {
        const [field, direction] = sortBy.split('-');
        const dir = direction === 'asc' ? 1 : -1;

        switch(field) {
            case 'brand': return a.brand.localeCompare(b.brand) * dir;
            case 'price': return (a.price - b.price) * dir;
            case 'material': return a.material.localeCompare(b.material) * dir;
            case 'quantity': return (a.quantity - b.quantity) * dir;
            default: return 0;
        }
    });
  }, [filaments, brandFilter, materialFilter, sortBy]);

  const clearFilters = () => {
      setBrandFilter('');
      setMaterialFilter('');
  }

  return (
    <AppShellInventory title="Inventario de Filamento">
      <div className="flex justify-between items-center mb-4">
        <Collapsible>
          <CollapsibleTrigger asChild>
            <Button variant="outline">
              <ChevronsUpDown className="mr-2 h-4 w-4" />
              Filtros y Ordenamiento
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <Card className="mt-4 absolute z-10">
              <CardHeader>
                <CardTitle>Filtros y Ordenamiento</CardTitle>
                <CardDescription>
                  Aplica filtros y ordena los resultados para encontrar filamentos fácilmente.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col md:flex-row gap-4">
                <div className="flex-1 space-y-2">
                  <Label>Marca</Label>
                  <Select value={brandFilter} onValueChange={(value) => setBrandFilter(value === 'all' ? '' : value)}>
                      <SelectTrigger>
                          <SelectValue placeholder="Todas las marcas" />
                      </SelectTrigger>
                      <SelectContent>
                          <SelectItem value="all">Todas las marcas</SelectItem>
                          {brandOptions.map(option => (
                              <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                          ))}
                      </SelectContent>
                  </Select>
                </div>
                <div className="flex-1 space-y-2">
                  <Label>Material</Label>
                  <Select value={materialFilter} onValueChange={(value) => setMaterialFilter(value === 'all' ? '' : value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Todos los materiales" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos los materiales</SelectItem>
                      {materialOptions.map(mat => (
                        <SelectItem key={mat} value={mat}>{mat}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex-1 space-y-2">
                  <Label>Ordenar por</Label>
                  <Select value={sortBy} onValueChange={(value) => setSortBy(value as SortOption)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Ordenar por..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="brand-asc">Marca (A-Z)</SelectItem>
                      <SelectItem value="brand-desc">Marca (Z-A)</SelectItem>
                      <SelectItem value="price-asc">Precio (Menor a Mayor)</SelectItem>
                      <SelectItem value="price-desc">Precio (Mayor a Menor)</SelectItem>
                      <SelectItem value="material-asc">Material (A-Z)</SelectItem>
                      <SelectItem value="material-desc">Material (Z-A)</SelectItem>
                      <SelectItem value="quantity-asc">Cantidad (Menor a Mayor)</SelectItem>
                      <SelectItem value="quantity-desc">Cantidad (Mayor a Menor)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
              <CardFooter>
                <Button variant="ghost" onClick={clearFilters}>
                  <X className="mr-2 h-4 w-4" />
                  Limpiar Filtros
                </Button>
              </CardFooter>
            </Card>
          </CollapsibleContent>
        </Collapsible>
        <Button onClick={() => openDialog()}>
          <PlusCircle className="mr-2" />
          Añadir Filamento
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {sortedAndFilteredFilaments.map((filament) => (
          <Card key={filament.id}>
            <CardHeader>
              <div className="flex justify-between items-start">
                  <div>
                    <CardTitle>{filament.brand} - {filament.color}</CardTitle>
                    <CardDescription>{filament.supplier}</CardDescription>
                  </div>
                  <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                          <Button variant="ghost" className="h-8 w-8 p-0">
                              <MoreVertical className="h-4 w-4" />
                          </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent>
                          <DropdownMenuItem onClick={() => openDialog(filament)}>
                              <Edit className="mr-2 h-4 w-4" /> Editar
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleDelete(filament.id)} className="text-destructive">
                              <Trash2 className="mr-2 h-4 w-4" /> Eliminar
                          </DropdownMenuItem>
                      </DropdownMenuContent>
                  </DropdownMenu>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
                <div 
                    className={`w-full h-4 rounded-full ${materialColors[filament.material]}`} 
                    title={`Material: ${filament.material}`}
                />
              <div>
                <div className="flex justify-between items-center mb-1 text-sm">
                  <span className="font-medium text-muted-foreground">Cantidad</span>
                  <span className="font-bold">{filament.quantity} bobinas</span>
                </div>
                <Progress value={(filament.quantity / 15) * 100} className="h-2" />
              </div>
              <div className="space-y-2">
                <div>
                    <div className="flex justify-between items-center mb-1 text-sm">
                      <span className="font-medium text-muted-foreground">Rendimiento</span>
                       <Badge variant="secondary" className="bg-green-100 text-green-800">
                         <DollarSign className="mr-1 h-3 w-3" />
                         {filamentPerformance[filament.id]?.toFixed(2) ?? '0.00'}
                       </Badge>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between items-center mb-1 text-sm">
                      <span className="font-medium text-muted-foreground">Veces Usado</span>
                       <Badge variant="secondary" className="bg-blue-100 text-blue-800">
                         <Repeat className="mr-1 h-3 w-3" />
                         {filamentUsageCount[filament.id] ?? 0}
                       </Badge>
                    </div>
                  </div>
               </div>
              <div className="text-sm text-muted-foreground space-y-1">
                <p><strong>Precio:</strong> ${filament.price.toFixed(2)}</p>
                <p><strong>Fecha Compra:</strong> {filament.purchaseDate ? new Date(filament.purchaseDate).toLocaleDateString() : 'N/A'}</p>
                <p><strong>Material:</strong> {filament.material}</p>
                {filament.observations && <p className="mt-2 italic"><strong>Obs:</strong> "{filament.observations}"</p>}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={isFilamentDialogOpen} onOpenChange={(open) => !open && closeDialog()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{selectedFilament ? 'Editar' : 'Añadir'} Filamento</DialogTitle>
            <DialogDescription>
              {selectedFilament ? 'Modifica los detalles del filamento.' : 'Añade un nuevo tipo de filamento a tu inventario.'}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="brand" className="text-right">Marca</Label>
              <Input id="brand" value={filamentFormData.brand} onChange={(e) => handleFormChange('brand', e.target.value)} className="col-span-3" />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="color" className="text-right">Color</Label>
              <Input id="color" value={filamentFormData.color} onChange={(e) => handleFormChange('color', e.target.value)} className="col-span-3" />
            </div>
             <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="material" className="text-right">Material</Label>
              <Select value={filamentFormData.material} onValueChange={(value) => handleFormChange('material', value as Filament['material'])}>
                <SelectTrigger className="col-span-3">
                  <SelectValue placeholder="Seleccionar material" />
                </SelectTrigger>
                <SelectContent>
                  {Object.keys(materialColors).map((mat) => (
                    <SelectItem key={mat} value={mat}>{mat}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="quantity" className="text-right">Cantidad</Label>
              <Input id="quantity" type="number" value={filamentFormData.quantity} onChange={(e) => handleFormChange('quantity', parseInt(e.target.value) || 0)} className="col-span-3" />
            </div>
             <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="price" className="text-right">Precio</Label>
              <Input id="price" type="number" step="0.01" value={filamentFormData.price} onChange={(e) => handleFormChange('price', parseFloat(e.target.value) || 0)} className="col-span-3" />
            </div>
             <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="supplier" className="text-right">Proveedor</Label>
                <Combobox
                    options={supplierOptions}
                    value={filamentFormData.supplier}
                    onChange={(value) => handleFormChange('supplier', value)}
                    placeholder="Seleccionar o crear proveedor"
                    searchPlaceholder="Buscar o crear..."
                    noResultsText="Crear nuevo proveedor"
                    className="col-span-3"
                />
            </div>
             <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="purchaseDate" className="text-right">Fecha Compra</Label>
              <Input id="purchaseDate" type="date" value={filamentFormData.purchaseDate} onChange={(e) => handleFormChange('purchaseDate', e.target.value)} className="col-span-3" />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="observations" className="text-right">Observaciones</Label>
              <Textarea id="observations" value={filamentFormData.observations} onChange={(e) => handleFormChange('observations', e.target.value)} className="col-span-3" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={closeDialog}>Cancelar</Button>
            <Button onClick={handleSaveFilament} disabled={isSaving}>
                {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Guardar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShellInventory>
  );
}
