
export type Client = {
  id: string;
  name: string;
};

export type Filament = {
  id: string;
  color: string;
  brand: string;
  material: 'PLA' | 'ABS' | 'PETG' | 'TPU' | 'Otro';
  price: number;
  quantity: number; // in kg or spools, assuming spools for now
  supplier: string;
  purchaseDate: string;
  observations?: string;
};

export type Model = {
  id: string;
  name: string;
  fileName: string;
  fileUrl?: string; // Kept for future cloud sync possibilities
  filePath?: string; // Kept for future cloud sync possibilities
  orderId: string; // To link model to a specific order
};

export type OrderStatus = 
  | 'Entregado' 
  | 'Listo' 
  | 'Correcciones' 
  | 'En producción' 
  | 'En diseño' 
  | 'En espera' 
  | 'Presupuesto' 
  | 'Garantía' 
  | 'Atrasado' 
  | 'Prototipado';

export type OrderPriority = 'Baja' | 'Media' | 'Alta';

export type Order = {
  id: string;
  client: string;
  description: string;
  requestDate: string;
  deadline: string;
  status: OrderStatus;
  priority: OrderPriority;
  amount: number;
  responsible: string;
  observations?: string;
  filamentIds?: string[];
  modelId?: string;
};

export type TransactionType = 'ingreso' | 'egreso';

export type TransactionCategory =
  | 'Venta'
  | 'Seña'
  | 'Pendiente'
  | 'Servicios'
  | 'Alquiler'
  | 'Insumos'
  | 'Filamento'
  | 'Garantía';

export type PaymentMethod = 'Crédito' | 'Debito' | 'Transferencia' | 'Efectivo';

export type Transaction = {
    id: string;
    client: string; // Could be a client name or supplier name
    date: string;
    description: string;
    type: TransactionType;
    amount: number;
    category: TransactionCategory;
    paymentMethod: PaymentMethod;
    observations?: string;
}
