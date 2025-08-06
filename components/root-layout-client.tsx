
"use client";

import React from 'react';
import { Toaster } from "@/components/ui/toaster";
import { useSettings } from '@/hooks/use-settings';
import { useAuth } from '@/hooks/use-auth';
import { PasswordPrompt } from '@/components/password-prompt';

export default function RootLayoutClient({ children }: { children: React.ReactNode }) {
    const { isAuthenticated } = useAuth();
    const { fontSize, theme } = useSettings();

     React.useEffect(() => {
        const root = window.document.documentElement;
        root.classList.remove("light", "dark");

        if (theme === "system") {
            const systemTheme = window.matchMedia("(prefers-color-scheme: dark)")
                .matches
                ? "dark"
                : "light";

            root.classList.add(systemTheme);
            return;
        }

        root.classList.add(theme);
    }, [theme]);


    return (
        <div style={{ fontSize: `${fontSize}px` }}>
            <PasswordPrompt />
            {isAuthenticated ? children : null}
            <Toaster />
        </div>
    );
}
