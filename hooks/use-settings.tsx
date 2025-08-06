
"use client";

import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { getAsset, setAsset } from '@/lib/idb';

type Theme = "light" | "dark" | "system";

interface SettingsContextType {
    lowStockThreshold: number;
    setLowStockThreshold: (value: number) => void;
    logoUrl: string | null;
    setLogoUrl: (file: File | null) => void;
    logoSize: number;
    setLogoSize: (size: number) => void;
    theme: Theme;
    setTheme: (theme: Theme) => void;
    fontSize: number;
    setFontSize: (size: number) => void;
    invoiceTheme: "light" | "dark";
    setInvoiceTheme: (theme: "light" | "dark") => void;
    instagram: string;
    setInstagram: (value: string) => void;
    gmail: string;
    setGmail: (value: string) => void;
    phone: string;
    setPhone: (value: string) => void;
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export function SettingsProvider({ children }: { children: ReactNode }) {
    const [lowStockThreshold, setLowStockThreshold] = useState(1);
    const [logoUrl, setLogoUrl] = useState<string | null>(null);
    const [logoSize, setLogoSize] = useState(40);
    const [theme, setTheme] = useState<Theme>('system');
    const [fontSize, setFontSize] = useState(16);
    const [invoiceTheme, setInvoiceTheme] = useState<'light' | 'dark'>('light');
    const [instagram, setInstagram] = useState('');
    const [gmail, setGmail] = useState('');
    const [phone, setPhone] = useState('');


    useEffect(() => {
        const loadSettings = async () => {
            const storedThreshold = localStorage.getItem('lowStockThreshold');
            if (storedThreshold) {
                setLowStockThreshold(parseInt(storedThreshold, 10));
            }
            
            const logoFile = await getAsset('logo');
            if (logoFile) {
                setLogoUrl(URL.createObjectURL(logoFile));
            }

            const storedLogoSize = localStorage.getItem('logoSize');
            if (storedLogoSize) {
                setLogoSize(parseInt(storedLogoSize, 10));
            }
            const storedTheme = localStorage.getItem('theme') as Theme | null;
            if (storedTheme) {
                handleSetTheme(storedTheme);
            }
            const storedFontSize = localStorage.getItem('fontSize');
            if (storedFontSize) {
                handleSetFontSize(parseInt(storedFontSize, 10));
            }
            const storedInvoiceTheme = localStorage.getItem('invoiceTheme') as 'light' | 'dark' | null;
            if (storedInvoiceTheme) {
                setInvoiceTheme(storedInvoiceTheme);
            }
            const storedInstagram = localStorage.getItem('instagram');
            if (storedInstagram) setInstagram(storedInstagram);
            const storedGmail = localStorage.getItem('gmail');
            if (storedGmail) setGmail(storedGmail);
            const storedPhone = localStorage.getItem('phone');
            if (storedPhone) setPhone(storedPhone);
        };
        loadSettings();
    }, []);

    const handleSetLowStockThreshold = (value: number) => {
        setLowStockThreshold(value);
        localStorage.setItem('lowStockThreshold', value.toString());
    };

    const handleSetLogoUrl = async (file: File | null) => {
        if (file) {
            await setAsset('logo', file);
            setLogoUrl(URL.createObjectURL(file));
        } else {
            await setAsset('logo', null);
            if(logoUrl) {
                URL.revokeObjectURL(logoUrl);
            }
            setLogoUrl(null);
        }
    };
    
    const handleSetLogoSize = (size: number) => {
        setLogoSize(size);
        localStorage.setItem('logoSize', size.toString());
    };

    const applyTheme = (themeToApply: Theme) => {
        const root = window.document.documentElement;
        root.classList.remove('light', 'dark');
        if (themeToApply === 'system') {
            const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
            root.classList.add(systemTheme);
        } else {
            root.classList.add(themeToApply);
        }
    };

    const handleSetTheme = (newTheme: Theme) => {
        setTheme(newTheme);
        localStorage.setItem('theme', newTheme);
        applyTheme(newTheme);
    };

    const handleSetInvoiceTheme = (theme: 'light' | 'dark') => {
        setInvoiceTheme(theme);
        localStorage.setItem('invoiceTheme', theme);
    };

    const handleSetFontSize = (size: number) => {
        setFontSize(size);
        localStorage.setItem('fontSize', size.toString());
        document.body.style.fontSize = `${size}px`;
    }

    const handleSetInstagram = (value: string) => {
        setInstagram(value);
        localStorage.setItem('instagram', value);
    };

    const handleSetGmail = (value: string) => {
        setGmail(value);
        localStorage.setItem('gmail', value);
    };

    const handleSetPhone = (value: string) => {
        setPhone(value);
        localStorage.setItem('phone', value);
    };

    useEffect(() => {
        applyTheme(theme);
        // Clean up object URL on unmount
        return () => {
            if (logoUrl) {
                URL.revokeObjectURL(logoUrl);
            }
        };
    }, []);

    return (
        <SettingsContext.Provider value={{ 
            lowStockThreshold, 
            setLowStockThreshold: handleSetLowStockThreshold,
            logoUrl,
            setLogoUrl: handleSetLogoUrl,
            logoSize,
            setLogoSize: handleSetLogoSize,
            theme,
            setTheme: handleSetTheme,
            fontSize,
            setFontSize: handleSetFontSize,
            invoiceTheme,
            setInvoiceTheme: handleSetInvoiceTheme,
            instagram,
            setInstagram: handleSetInstagram,
            gmail,
            setGmail: handleSetGmail,
            phone,
            setPhone: handleSetPhone,
        }}>
            {children}
        </SettingsContext.Provider>
    );
}

export function useSettings() {
    const context = useContext(SettingsContext);
    if (context === undefined) {
        throw new Error('useSettings must be used within a SettingsProvider');
    }
    return context;
}
