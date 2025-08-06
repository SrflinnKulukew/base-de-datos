
"use client";

import { useState, useEffect, useMemo } from 'react';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, addDoc, doc, updateDoc, deleteDoc, setDoc, getDoc, query, where, getDocs, writeBatch } from 'firebase/firestore';
import { AppShellModels } from '@/components/app-shell-models';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PlusCircle, Edit, Trash2, MoreVertical, Box, Download, Loader2, X } from 'lucide-react';
import type { Model, Order } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../ui/dropdown-menu';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { addModel as addModelToDb, getModel as getModelFromDb, deleteModel as deleteModelFromDb } from '@/lib/idb';
import { Combobox } from '../ui/combobox';
import { Progress } from '../ui/progress';


type ModelFormData = Omit<Model, 'id' | 'fileUrl' | 'filePath'>;

const defaultModel: ModelFormData = {
  name: '',
  orderId: '',
  fileName: '',
};

export default function ModelsClientPage() {
  const [models, setModels] = useState<Model[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [isModelDialogOpen, setIsModelDialogOpen] = useState(false);
  const [selectedModel, setSelectedModel] = useState<Model | null>(null);
  const [modelFormData, setModelFormData] = useState<ModelFormData>(defaultModel);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  
  const { toast } = useToast();

  useEffect(() => {
    const unsubscribeModels = onSnapshot(collection(db, 'models'), (snapshot) => {
      const modelsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Model));
      setModels(modelsData);
    });
    const unsubscribeOrders = onSnapshot(collection(db, 'orders'), (snapshot) => {
        const ordersData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Order));
        setOrders(ordersData);
    });
    return () => {
      unsubscribeModels();
      unsubscribeOrders();
    };
  }, []);

  const handleFormChange = (field: keyof ModelFormData, value: string) => {
    setModelFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const openDialog = (model: Model | null = null) => {
    setSelectedModel(model);
    setModelFormData(model ? { name: model.name, orderId: model.orderId, fileName: model.fileName } : defaultModel);
    setSelectedFile(null);
    setIsModelDialogOpen(true);
  };

  const closeDialog = () => {
    setIsModelDialogOpen(false);
    setSelectedModel(null);
    setModelFormData(defaultModel);
    setSelectedFile(null);
    setIsUploading(false);
  };
  
  const handleSaveModel = async () => {
    if (isUploading) return;
    
    if (!modelFormData.name || !modelFormData.orderId) {
      toast({ variant: "destructive", title: "Error", description: "El nombre y el pedido asociado son requeridos." });
      return;
    }
    
    if (!selectedFile && !selectedModel) {
      toast({ variant: "destructive", title: "Error", description: "Debes seleccionar un archivo para un nuevo modelo." });
      return;
    }

    setIsUploading(true);

    try {
        const modelId = selectedModel ? selectedModel.id : doc(collection(db, 'models')).id;
        
        if (selectedFile) {
            await addModelToDb(modelId, selectedFile);
        }

        const modelData: Omit<Model, 'id'> = {
            name: modelFormData.name,
            orderId: modelFormData.orderId,
            fileName: selectedFile?.name || selectedModel?.fileName || '',
        };

        await setDoc(doc(db, "models", modelId), modelData);

        const orderRef = doc(db, 'orders', modelFormData.orderId);
        await updateDoc(orderRef, { modelId: modelId });

        toast({ title: "Modelo Guardado", description: "El modelo se ha guardado correctamente." });
        closeDialog();

    } catch (error) {
        console.error("Error saving model: ", error);
        toast({ variant: "destructive", title: "Error", description: `No se pudo guardar el modelo.` });
    } finally {
        setIsUploading(false);
    }
  };
  
  const handleDeleteModel = async (modelToDelete: Model) => {
    try {
      // Find orders associated with this model and unlink them in a batch
      const batch = writeBatch(db);
      const ordersToUpdateQuery = query(collection(db, 'orders'), where('modelId', '==', modelToDelete.id));
      const querySnapshot = await getDocs(ordersToUpdateQuery);
      
      querySnapshot.forEach(orderDoc => {
          batch.update(orderDoc.ref, { modelId: '' });
      });

      // Delete the model from Firestore
      const modelRef = doc(db, 'models', modelToDelete.id);
      batch.delete(modelRef);
      
      // Commit the batch
      await batch.commit();

      // Delete from local IndexedDB
      await deleteModelFromDb(modelToDelete.id);

      toast({
        title: 'Modelo Eliminado',
        description: 'El modelo se ha desvinculado de todos los pedidos y eliminado.',
      });
    } catch (error) {
      console.error('Error deleting model: ', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'No se pudo eliminar el modelo. Inténtalo de nuevo.',
      });
    }
  };


  const handleDownload = async (model: Model) => {
    const file = await getModelFromDb(model.id);
    if (file) {
        const url = URL.createObjectURL(file);
        const a = document.createElement('a');
        a.href = url;
        a.download = model.fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    } else {
        toast({
            variant: "destructive",
            title: "Error de descarga",
            description: "El archivo del modelo no se encontró en el almacenamiento local.",
        });
    }
  };

  const getOrderDescription = (orderId: string) => {
    const order = orders.find(o => o.id === orderId);
    return order ? `${order.client} - ${order.description.substring(0, 30)}...` : 'Pedido no encontrado';
  }

  const orderOptions = useMemo(() => orders.map(o => ({ value: o.id, label: `${o.client} - ${o.description}` })), [orders]);

  const searchOptions = useMemo(() => {
    const modelBasedOptions = models.map(m => ({ value: m.name, label: `Modelo: ${m.name}`}));
    const orderBasedOptions = orders.map(o => ({ value: getOrderDescription(o.id), label: `Pedido: ${getOrderDescription(o.id)}`}));
    return [...new Map([...modelBasedOptions, ...orderBasedOptions].map(item => [item.label, item])).values()];
  }, [models, orders]);
  
  const filteredModels = useMemo(() => {
    if (!searchTerm) return models;

    const lowercasedFilter = searchTerm.toLowerCase();
    return models.filter(model => {
        const orderInfo = getOrderDescription(model.orderId).toLowerCase();
        return (
            model.name.toLowerCase().includes(lowercasedFilter) ||
            model.fileName.toLowerCase().includes(lowercasedFilter) ||
            orderInfo.includes(lowercasedFilter)
        );
    });
  }, [models, searchTerm, orders]);

  return (
    <AppShellModels title="Biblioteca de Modelos 3D">
      <div className="flex justify-between items-center mb-4 gap-4">
        <div className="flex-1 flex gap-2 items-center">
            <Combobox
                options={searchOptions}
                value={searchTerm}
                onChange={(value) => setSearchTerm(value)}
                placeholder="Buscar por nombre o pedido..."
                searchPlaceholder="Buscar modelo o pedido..."
                noResultsText="No se encontraron resultados."
                className="max-w-sm"
            />
             {searchTerm && (
                <Button variant="ghost" size="icon" onClick={() => setSearchTerm('')} className="h-9 w-9">
                    <X className="h-4 w-4" />
                </Button>
            )}
        </div>
        <Button onClick={() => openDialog()}>
          <PlusCircle className="mr-2" />
          Añadir Modelo
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {filteredModels.map((model) => (
          <Card key={model.id}>
            <CardHeader className="flex flex-row justify-between items-start">
              <div>
                <CardTitle className="truncate" title={model.name}>{model.name}</CardTitle>
                <CardDescription className="truncate" title={model.fileName}>{model.fileName}</CardDescription>
              </div>
               <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="ghost" className="h-8 w-8 p-0">
                        <MoreVertical className="h-4 w-4" />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                    <DropdownMenuItem onClick={() => openDialog(model)}>
                        <Edit className="mr-2 h-4 w-4" /> Editar
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleDeleteModel(model)} className="text-destructive">
                        <Trash2 className="mr-2 h-4 w-4" /> Eliminar
                    </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-center bg-muted/40 rounded-lg h-32">
                <Box className="w-16 h-16 text-muted-foreground" />
              </div>
              <p className="text-sm text-muted-foreground mt-2">
                Pedido: <span className="font-medium text-foreground">{getOrderDescription(model.orderId)}</span>
              </p>
            </CardContent>
            <CardFooter>
                 <Button variant="outline" className="w-full" onClick={() => handleDownload(model)}>
                    <Download className="mr-2 h-4 w-4" />
                    Descargar
                 </Button>
            </CardFooter>
          </Card>
        ))}
      </div>

      <Dialog open={isModelDialogOpen} onOpenChange={(open) => !open && closeDialog()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{selectedModel ? 'Editar' : 'Añadir'} Modelo</DialogTitle>
            <DialogDescription>
              {selectedModel ? 'Modifica los detalles del modelo.' : 'Añade un nuevo modelo a tu biblioteca asociándolo a un pedido.'}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="name" className="text-right">Nombre</Label>
              <Input id="name" value={modelFormData.name} onChange={(e) => handleFormChange('name', e.target.value)} className="col-span-3" />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="orderId" className="text-right">Pedido</Label>
              <Select value={modelFormData.orderId} onValueChange={(value) => handleFormChange('orderId', value)}>
                  <SelectTrigger className="col-span-3">
                      <SelectValue placeholder="Seleccionar un pedido" />
                  </SelectTrigger>
                  <SelectContent>
                      {orderOptions.map((opt) => <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>)}
                  </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="file" className="text-right">Archivo</Label>
              <div className="col-span-3">
                <Input id="file" type="file" onChange={handleFileChange} disabled={isUploading} accept=".stl,.obj,.3mf,.f3d" />
                {selectedFile && <p className="text-sm text-muted-foreground mt-2 truncate">{selectedFile.name}</p>}
                {selectedModel && !selectedFile && <p className="text-sm text-muted-foreground mt-2 truncate">{selectedModel.fileName}</p>}
              </div>
            </div>
             {isUploading && (
                <div className="col-span-4">
                    <Progress value={undefined} />
                    <p className="text-sm text-muted-foreground text-center mt-2">Subiendo archivo...</p>
                </div>
             )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={closeDialog} disabled={isUploading}>Cancelar</Button>
            <Button onClick={handleSaveModel} disabled={isUploading}>
              {isUploading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isUploading ? 'Guardando...' : 'Guardar Modelo'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShellModels>
  );
}
