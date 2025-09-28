// Configuration des pays et devises pour l'Afrique de l'Ouest
export const COUNTRIES_CURRENCIES = {
  'Sénégal': { code: 'SN', currency: 'FCFA', symbol: 'F', rate: 1 },
  'Côte d\'Ivoire': { code: 'CI', currency: 'FCFA', symbol: 'F', rate: 1 },
  'Mali': { code: 'ML', currency: 'FCFA', symbol: 'F', rate: 1 },
  'Burkina Faso': { code: 'BF', currency: 'FCFA', symbol: 'F', rate: 1 },
  'Niger': { code: 'NE', currency: 'FCFA', symbol: 'F', rate: 1 },
  'Guinée': { code: 'GN', currency: 'GNF', symbol: 'FG', rate: 0.0001 },
  'Togo': { code: 'TG', currency: 'FCFA', symbol: 'F', rate: 1 },
  'Bénin': { code: 'BJ', currency: 'FCFA', symbol: 'F', rate: 1 },
  'Mauritanie': { code: 'MR', currency: 'MRO', symbol: 'UM', rate: 0.003 },
  'Gambie': { code: 'GM', currency: 'GMD', symbol: 'D', rate: 0.013 },
  'Guinée-Bissau': { code: 'GW', currency: 'XOF', symbol: 'F', rate: 1 },
  'Sierra Leone': { code: 'SL', currency: 'SLL', symbol: 'Le', rate: 0.00005 },
  'Libéria': { code: 'LR', currency: 'LRD', symbol: '$', rate: 0.005 },
  'Ghana': { code: 'GH', currency: 'GHS', symbol: '₵', rate: 0.065 },
  'Nigeria': { code: 'NG', currency: 'NGN', symbol: '₦', rate: 0.0007 },
} as const;

export type Country = keyof typeof COUNTRIES_CURRENCIES;
export type Currency = typeof COUNTRIES_CURRENCIES[Country]['currency'];

export const getCurrencyForCountry = (country: Country) => {
  return COUNTRIES_CURRENCIES[country];
};

export const getCountriesList = () => {
  return Object.keys(COUNTRIES_CURRENCIES) as Country[];
};

export const formatCurrency = (amount: number, country: Country): string => {
  const currencyInfo = COUNTRIES_CURRENCIES[country];
  const formattedAmount = Math.round(amount * currencyInfo.rate * 100) / 100;

  if (currencyInfo.symbol === 'F') {
    return `${formattedAmount.toLocaleString()} ${currencyInfo.symbol}`;
  } else {
    return `${currencyInfo.symbol}${formattedAmount.toLocaleString()}`;
  }
};
