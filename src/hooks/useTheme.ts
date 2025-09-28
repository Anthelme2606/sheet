import { useState, useEffect } from 'react';

type Theme = 'light' | 'dark' | 'system';

export const useTheme = () => {
  const [theme, setTheme] = useState<Theme>('system');
  const [isDarkMode, setIsDarkMode] = useState(false);

  // Fonction pour déterminer si le mode sombre doit être actif
  const shouldUseDarkMode = (currentTheme: Theme) => {
    if (currentTheme === 'dark') return true;
    if (currentTheme === 'light') return false;
    // system theme
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  };

  // Fonction pour appliquer le thème avec transition
  const applyTheme = (currentTheme: Theme) => {
    const darkMode = shouldUseDarkMode(currentTheme);
    setIsDarkMode(darkMode);

    // Ajouter une classe de transition pour un changement fluide
    document.documentElement.classList.add('transition-colors');
    document.documentElement.classList.add('duration-300');

    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }

    // Retirer la classe de transition après un délai
    setTimeout(() => {
      document.documentElement.classList.remove('transition-colors', 'duration-300');
    }, 300);
  };

  // Charger le thème depuis localStorage au montage
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') as Theme;
    if (savedTheme && ['light', 'dark', 'system'].includes(savedTheme)) {
      setTheme(savedTheme);
      applyTheme(savedTheme);
    } else {
      // Si pas de thème sauvegardé, utiliser le système
      applyTheme('system');
    }
  }, []);

  // Écouter les changements de préférence système
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

    const handleChange = () => {
      if (theme === 'system') {
        applyTheme('system');
      }
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [theme]);

  // Fonction pour changer le thème
  const changeTheme = (newTheme: Theme) => {
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
    applyTheme(newTheme);
  };

  // Fonction pour basculer entre light et dark
  const toggleTheme = () => {
    const newTheme = isDarkMode ? 'light' : 'dark';
    changeTheme(newTheme);
  };

  return {
    theme,
    isDarkMode,
    changeTheme,
    toggleTheme,
  };
};
