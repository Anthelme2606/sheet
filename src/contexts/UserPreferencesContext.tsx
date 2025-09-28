import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { getCurrencyForCountry, Country, getCountriesList } from '@/lib/currencies';

interface UserPreferences {
  country: Country | '';
  currency: string;
  phone?: string;
  language: string;
  timezone: string;
}

interface UserPreferencesContextType {
  preferences: UserPreferences;
  updatePreferences: (updates: Partial<UserPreferences>) => void;
  formatCurrency: (amount: number) => string;
  getCurrencySymbol: () => string;
}

const defaultPreferences: UserPreferences = {
  country: '',
  currency: 'FCFA',
  phone: '',
  language: 'fr',
  timezone: 'Africa/Dakar',
};

const UserPreferencesContext = createContext<UserPreferencesContextType | undefined>(undefined);

export function UserPreferencesProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] = useState<UserPreferences>(defaultPreferences);

  // Charger les préférences depuis localStorage au montage
  useEffect(() => {
    const saved = localStorage.getItem('userPreferences');
    if (saved) {
      try {
        const parsedPreferences = JSON.parse(saved);
        setPreferences({ ...defaultPreferences, ...parsedPreferences });
      } catch (error) {
        console.error('Erreur lors du chargement des préférences:', error);
      }
    }
  }, []);

  // Sauvegarder les préférences dans localStorage quand elles changent
  useEffect(() => {
    localStorage.setItem('userPreferences', JSON.stringify(preferences));
  }, [preferences]);

  const updatePreferences = (updates: Partial<UserPreferences>) => {
    setPreferences(prev => {
      const newPrefs = { ...prev, ...updates };

      // Si le pays change, mettre à jour automatiquement la devise
      if (updates.country && updates.country !== prev.country) {
        const currencyInfo = getCurrencyForCountry(updates.country as Country);
        newPrefs.currency = currencyInfo.currency;
      }

      return newPrefs;
    });
  };

  const formatCurrency = (amount: number): string => {
    if (!preferences.country) {
      return `${amount.toLocaleString()} ${preferences.currency}`;
    }

    const currencyInfo = getCurrencyForCountry(preferences.country as Country);
    const formattedAmount = Math.round(amount * currencyInfo.rate * 100) / 100;

    if (currencyInfo.symbol === 'F') {
      return `${formattedAmount.toLocaleString()} ${currencyInfo.symbol}`;
    } else {
      return `${currencyInfo.symbol}${formattedAmount.toLocaleString()}`;
    }
  };

  const getCurrencySymbol = (): string => {
    if (!preferences.country) {
      return preferences.currency;
    }

    const currencyInfo = getCurrencyForCountry(preferences.country as Country);
    return currencyInfo.symbol;
  };

  return (
    <UserPreferencesContext.Provider value={{
      preferences,
      updatePreferences,
      formatCurrency,
      getCurrencySymbol,
    }}>
      {children}
    </UserPreferencesContext.Provider>
  );
}

export function useUserPreferences() {
  const context = useContext(UserPreferencesContext);
  if (context === undefined) {
    throw new Error('useUserPreferences must be used within a UserPreferencesProvider');
  }
  return context;
}
