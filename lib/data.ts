
import type { Client, Filament, Order, Transaction } from './types';

// This file is now a fallback and will be deprecated.
// Data is now being fetched from Firebase Firestore in real-time.

export const clients: Client[] = [
  { id: '1', name: 'Tech Solutions Inc.' },
];

export const filaments: Filament[] = [
  {
    id: 'f1',
    color: 'Rojo Fuego',
    brand: 'ColorPrint',
    material: 'PLA',
    price: 25.99,
    quantity: 8,
    supplier: '3D Materiales GDA',
    purchaseDate: '2023-10-15',
    observations: 'Ideal para piezas decorativas.',
  },
];

export const orders: Order[] = [
  {
    id: 'ord1',
    client: 'Tech Solutions Inc.',
    description: 'Prototipo de carcasa para nuevo dispositivo electrónico. Requiere alta precisión.',
    requestDate: '2023-11-01',
    deadline: '2023-11-15',
    status: 'En producción',
    priority: 'Alta',
    amount: 150.0,
    responsible: 'Jairo',
    observations: 'Usar PLA Rojo Fuego.',
    filamentId: 'f1',
  },
];

export const transactions: Transaction[] = [
    {
        id: 'txn1',
        client: 'Tech Solutions Inc.',
        date: '2023-11-15',
        description: 'Pago por prototipo de carcasa',
        type: 'ingreso',
        amount: 150.00,
        category: 'Venta',
        paymentMethod: 'Transferencia',
        observations: 'Pago completo recibido.',
    },
];

    