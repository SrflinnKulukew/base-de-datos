
"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';

const DEFAULT_PASSWORD = '3DAdmin';
const AUTH_KEY = 'isAuthenticated';
const passwordDocRef = doc(db, 'config', 'security');

interface AuthContextType {
  isAuthenticated: boolean;
  login: (password: string) => Promise<boolean>;
  changePassword: (oldPassword: string, newPassword: string) => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Helper function to get password from Firestore
const getPasswordFromDb = async (): Promise<string> => {
    try {
        const docSnap = await getDoc(passwordDocRef);
        if (docSnap.exists()) {
            return docSnap.data().password || DEFAULT_PASSWORD;
        } else {
            // If the document doesn't exist, create it with the default password
            await setDoc(passwordDocRef, { password: DEFAULT_PASSWORD });
            return DEFAULT_PASSWORD;
        }
    } catch (error) {
        console.error("Error fetching password from Firestore: ", error);
        return DEFAULT_PASSWORD; // Fallback to default if there's an error
    }
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const checkSession = () => {
        try {
            const storedAuth = sessionStorage.getItem(AUTH_KEY);
            if (storedAuth === 'true') {
                setIsAuthenticated(true);
            }
        } catch (error) {
            console.error("Could not access sessionStorage", error);
        } finally {
            setIsLoading(false);
        }
    };
    checkSession();
  }, []);

  const login = async (passwordAttempt: string): Promise<boolean> => {
    const correctPassword = await getPasswordFromDb();
    if (passwordAttempt === correctPassword) {
        setIsAuthenticated(true);
        try {
            sessionStorage.setItem(AUTH_KEY, 'true');
        } catch (error) {
            console.error("Could not access sessionStorage", error);
        }
        return true;
    }
    return false;
  };

  const changePassword = async (oldPassword: string, newPassword: string): Promise<boolean> => {
    const correctPassword = await getPasswordFromDb();
    if (oldPassword !== correctPassword) {
        return false;
    }
    
    try {
        await setDoc(passwordDocRef, { password: newPassword });
        return true;
    } catch (error) {
        console.error("Error updating password in Firestore: ", error);
        return false; 
    }
  };

  if (isLoading) {
    return null; // Or a loading spinner covering the whole page
  }
  
  const value = { isAuthenticated, login, changePassword };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
