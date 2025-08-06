
"use client";

import { useState } from 'react';
import { AppShellSettings } from '@/components/app-shell-settings';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { useSettings } from '@/hooks/use-settings';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '../ui/button';
import { Slider } from '../ui/slider';
import { RadioGroup, RadioGroupItem } from '../ui/radio-group';
import { Sun, Moon, Laptop, Egg, KeyRound } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '../ui/dialog';
import { useToast } from '@/hooks/use-toast';

export default function SettingsClientPage() {
    const { 
        lowStockThreshold, 
        setLowStockThreshold, 
        logoUrl, 
        setLogoUrl,
        logoSize,
        setLogoSize,
        theme,
        setTheme,
        fontSize,
        setFontSize,
        invoiceTheme,
        setInvoiceTheme,
        instagram,
        setInstagram,
        gmail,
        setGmail,
        phone,
        setPhone,
    } = useSettings();
    const { changePassword } = useAuth();
    const { toast } = useToast();

    const [isEasterEggVisible, setIsEasterEggVisible] = useState(false);
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [isChangingPassword, setIsChangingPassword] = useState(false);


    const handlePasswordChange = async () => {
        if (newPassword !== confirmPassword) {
            toast({ variant: 'destructive', title: 'Error', description: 'Las nuevas contraseñas no coinciden.' });
            return;
        }
        if (!currentPassword || !newPassword) {
            toast({ variant: 'destructive', title: 'Error', description: 'Por favor, completa todos los campos.' });
            return;
        }
        
        setIsChangingPassword(true);
        const success = await changePassword(currentPassword, newPassword);

        if (success) {
            toast({ title: 'Éxito', description: 'La contraseña ha sido cambiada correctamente.' });
            setCurrentPassword('');
            setNewPassword('');
            setConfirmPassword('');
        } else {
            toast({ variant: 'destructive', title: 'Error', description: 'La contraseña actual es incorrecta o no se pudo cambiar.' });
        }
        setIsChangingPassword(false);
    };

    const handleLogoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            setLogoUrl(file);
        }
    };

    return (
        <AppShellSettings title="Ajustes">
            <div className="space-y-6">
                 <Card>
                    <CardHeader>
                        <CardTitle className='text-lg'>Apariencia</CardTitle>
                        <CardDescription>Personaliza el aspecto de la aplicación.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div>
                            <Label>Tema de la Aplicación</Label>
                            <RadioGroup 
                                value={theme} 
                                onValueChange={(value) => setTheme(value as "light" | "dark" | "system")}
                                className="grid grid-cols-3 gap-4 mt-2"
                            >
                                <div>
                                    <RadioGroupItem value="light" id="light" className="peer sr-only" />
                                    <Label htmlFor="light" className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary">
                                        <Sun className="mb-2" />
                                        Claro
                                    </Label>
                                </div>

                                <div>
                                    <RadioGroupItem value="dark" id="dark" className="peer sr-only" />
                                    <Label htmlFor="dark" className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary">
                                        <Moon className="mb-2" />
                                        Oscuro
                                    </Label>
                                </div>
                                
                                <div>
                                    <RadioGroupItem value="system" id="system" className="peer sr-only" />
                                    <Label htmlFor="system" className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary">
                                        <Laptop className="mb-2" />
                                        Sistema
                                    </Label>
                                </div>
                            </RadioGroup>
                        </div>
                         <div className="space-y-2">
                            <Label htmlFor="font-size">Tamaño de la Fuente ({fontSize}px)</Label>
                            <Slider
                                id="font-size"
                                min={12}
                                max={20}
                                step={1}
                                value={[fontSize]}
                                onValueChange={(value) => setFontSize(value[0])}
                                className="w-full"
                            />
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle className='text-lg'>Seguridad</CardTitle>
                        <CardDescription>Gestiona la contraseña de acceso a la aplicación.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="current-password">Contraseña Actual</Label>
                            <Input id="current-password" type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="new-password">Nueva Contraseña</Label>
                            <Input id="new-password" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="confirm-password">Confirmar Nueva Contraseña</Label>
                            <Input id="confirm-password" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
                        </div>
                        <Button onClick={handlePasswordChange} disabled={isChangingPassword || !newPassword || newPassword !== confirmPassword}>
                            <KeyRound className="mr-2 h-4 w-4"/>
                            Cambiar Contraseña
                        </Button>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle className='text-lg'>Configuración de Facturas</CardTitle>
                        <CardDescription>Personaliza la apariencia de los detalles de pedido en PDF.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                         <div>
                            <Label>Tema de la Factura (PDF)</Label>
                            <RadioGroup 
                                value={invoiceTheme} 
                                onValueChange={(value) => setInvoiceTheme(value as "light" | "dark")}
                                className="grid grid-cols-2 gap-4 mt-2"
                            >
                                <div>
                                    <RadioGroupItem value="light" id="invoice-light" className="peer sr-only" />
                                    <Label htmlFor="invoice-light" className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary">
                                        <Sun className="mb-2" />
                                        Claro
                                    </Label>
                                </div>

                                <div>
                                    <RadioGroupItem value="dark" id="invoice-dark" className="peer sr-only" />
                                    <Label htmlFor="invoice-dark" className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary">
                                        <Moon className="mb-2" />
                                        Oscuro
                                    </Label>
                                </div>
                            </RadioGroup>
                        </div>
                        <div className="grid w-full max-w-sm items-center gap-1.5">
                            <Label htmlFor="logo-upload">Logo de la Empresa</Label>
                            <Input
                                id="logo-upload"
                                type="file"
                                accept="image/*"
                                onChange={handleLogoChange}
                                className="w-full"
                            />
                        </div>
                        {logoUrl && (
                            <div className="space-y-4">
                                <div>
                                    <Label htmlFor="logo-size">Ajustar Tamaño del Logo ({logoSize}px)</Label>
                                    <Slider
                                        id="logo-size"
                                        min={20}
                                        max={150}
                                        step={1}
                                        value={[logoSize]}
                                        onValueChange={(value) => setLogoSize(value[0])}
                                        className="w-full mt-2"
                                    />
                                </div>
                                <div>
                                    <Label>Vista Previa</Label>
                                    <div className="mt-2 p-4 bg-slate-100 dark:bg-slate-800 rounded-md flex items-center justify-center">
                                        <img 
                                            src={logoUrl} 
                                            alt="Logo Preview" 
                                            className="w-auto rounded-md"
                                            style={{ height: `${logoSize}px` }}
                                        />
                                    </div>
                                </div>
                            </div>
                        )}
                         <div className="space-y-4">
                            <h3 className="text-md font-medium">Datos de Contacto</h3>
                             <div className="grid w-full max-w-sm items-center gap-1.5">
                                <Label htmlFor="gmail">Gmail</Label>
                                <Input id="gmail" value={gmail} onChange={(e) => setGmail(e.target.value)} placeholder="tu@email.com" />
                            </div>
                            <div className="grid w-full max-w-sm items-center gap-1.5">
                                <Label htmlFor="instagram">Instagram</Label>
                                <Input id="instagram" value={instagram} onChange={(e) => setInstagram(e.target.value)} placeholder="@tuusuario" />
                            </div>
                            <div className="grid w-full max-w-sm items-center gap-1.5">
                                <Label htmlFor="phone">Teléfono</Label>
                                <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+54 9 11 1234-5678" />
                            </div>
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle className='text-lg'>Configuración de Alertas</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="grid w-full max-w-sm items-center gap-1.5">
                            <Label htmlFor="low-stock">Notificar stock bajo (bobinas)</Label>
                            <Input
                                type="number"
                                id="low-stock"
                                value={lowStockThreshold}
                                onChange={(e) => setLowStockThreshold(parseInt(e.target.value, 10) || 0)}
                                className="w-32"
                            />
                        </div>
                    </CardContent>
                </Card>
                 <div className="flex justify-end">
                    <Button variant="ghost" size="icon" onClick={() => setIsEasterEggVisible(true)}>
                        <Egg />
                    </Button>
                </div>
            </div>

            <Dialog open={isEasterEggVisible} onOpenChange={setIsEasterEggVisible}>
                <DialogContent className="max-w-4xl p-0">
                    <DialogTitle className="sr-only">Easter Egg Video</DialogTitle>
                    <div className="aspect-video">
                       <iframe
                            className="w-full h-full"
                            src="https://www.youtube.com/embed/YxnvXgk42mI?autoplay=1&mute=1&loop=1&playlist=YxnvXgk42mI"
                            title="YouTube video player"
                            frameBorder="0"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                        ></iframe>
                    </div>
                </DialogContent>
            </Dialog>
        </AppShellSettings>
    )
}
