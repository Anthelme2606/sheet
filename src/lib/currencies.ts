// Pays d'Afrique et devises principales
// Note: les taux ici sont symboliques pour formatage; branchez un service FX si besoin.
export const COUNTRIES_CURRENCIES = {
  // Afrique du Nord
  'Algérie': { code: 'DZ', currency: 'DZD', symbol: 'دج', rate: 0.0075 },
  'Égypte': { code: 'EG', currency: 'EGP', symbol: '£', rate: 0.021 },
  'Libye': { code: 'LY', currency: 'LYD', symbol: 'ل.د', rate: 0.21 },
  'Maroc': { code: 'MA', currency: 'MAD', symbol: 'DH', rate: 0.098 },
  'Mauritanie': { code: 'MR', currency: 'MRU', symbol: 'UM', rate: 0.026 },
  'Soudan': { code: 'SD', currency: 'SDG', symbol: '£', rate: 0.0017 },
  'Tunisie': { code: 'TN', currency: 'TND', symbol: 'د.ت', rate: 0.32 },
  'Sahara occidental': { code: 'EH', currency: 'MAD', symbol: 'DH', rate: 0.098 },

  // Afrique de l'Ouest (UEMOA XOF, autres selon pays)
  'Bénin': { code: 'BJ', currency: 'XOF', symbol: 'F', rate: 1 },
  'Burkina Faso': { code: 'BF', currency: 'XOF', symbol: 'F', rate: 1 },
  'Cabo Verde': { code: 'CV', currency: 'CVE', symbol: '$', rate: 0.0096 },
  'Côte d\'Ivoire': { code: 'CI', currency: 'XOF', symbol: 'F', rate: 1 },
  'Gambie': { code: 'GM', currency: 'GMD', symbol: 'D', rate: 0.016 },
  'Ghana': { code: 'GH', currency: 'GHS', symbol: '₵', rate: 0.083 },
  'Guinée': { code: 'GN', currency: 'GNF', symbol: 'FG', rate: 0.00012 },
  'Guinée-Bissau': { code: 'GW', currency: 'XOF', symbol: 'F', rate: 1 },
  'Libéria': { code: 'LR', currency: 'LRD', symbol: '$', rate: 0.0052 },
  'Mali': { code: 'ML', currency: 'XOF', symbol: 'F', rate: 1 },
  'Niger': { code: 'NE', currency: 'XOF', symbol: 'F', rate: 1 },
  'Nigeria': { code: 'NG', currency: 'NGN', symbol: '₦', rate: 0.00075 },
  'Sénégal': { code: 'SN', currency: 'XOF', symbol: 'F', rate: 1 },
  'Sierra Leone': { code: 'SL', currency: 'SLE', symbol: 'Le', rate: 0.05 },
  'Togo': { code: 'TG', currency: 'XOF', symbol: 'F', rate: 1 },

  // Afrique Centrale (CEMAC XAF, plus Sao Tomé)
  'Cameroun': { code: 'CM', currency: 'XAF', symbol: 'F', rate: 1 },
  'République centrafricaine': { code: 'CF', currency: 'XAF', symbol: 'F', rate: 1 },
  'Tchad': { code: 'TD', currency: 'XAF', symbol: 'F', rate: 1 },
  'Congo (Brazzaville)': { code: 'CG', currency: 'XAF', symbol: 'F', rate: 1 },
  'Guinée équatoriale': { code: 'GQ', currency: 'XAF', symbol: 'F', rate: 1 },
  'Gabon': { code: 'GA', currency: 'XAF', symbol: 'F', rate: 1 },
  'Sao Tomé-et-Principe': { code: 'ST', currency: 'STN', symbol: 'Db', rate: 0.043 },

  // Afrique de l'Est
  'Burundi': { code: 'BI', currency: 'BIF', symbol: 'FBu', rate: 0.00036 },
  'Comores': { code: 'KM', currency: 'KMF', symbol: 'CF', rate: 0.0022 },
  'Djibouti': { code: 'DJ', currency: 'DJF', symbol: 'Fdj', rate: 0.0056 },
  'Érythrée': { code: 'ER', currency: 'ERN', symbol: 'Nfk', rate: 0.066 },
  'Éthiopie': { code: 'ET', currency: 'ETB', symbol: 'Br', rate: 0.018 },
  'Kenya': { code: 'KE', currency: 'KES', symbol: 'Sh', rate: 0.0076 },
  'Madagascar': { code: 'MG', currency: 'MGA', symbol: 'Ar', rate: 0.00022 },
  'Malawi': { code: 'MW', currency: 'MWK', symbol: 'MK', rate: 0.00059 },
  'Maurice': { code: 'MU', currency: 'MUR', symbol: '₨', rate: 0.022 },
  'Mozambique': { code: 'MZ', currency: 'MZN', symbol: 'MT', rate: 0.016 },
  'Rwanda': { code: 'RW', currency: 'RWF', symbol: 'FRw', rate: 0.0008 },
  'Seychelles': { code: 'SC', currency: 'SCR', symbol: '₨', rate: 0.074 },
  'Somalie': { code: 'SO', currency: 'SOS', symbol: 'Sh', rate: 0.0018 },
  'Soudan du Sud': { code: 'SS', currency: 'SSP', symbol: '£', rate: 0.007 },
  'Tanzanie': { code: 'TZ', currency: 'TZS', symbol: 'Sh', rate: 0.00039 },
  'Ouganda': { code: 'UG', currency: 'UGX', symbol: 'USh', rate: 0.00026 },

  // Afrique australe
  'Angola': { code: 'AO', currency: 'AOA', symbol: 'Kz', rate: 0.0012 },
  'Botswana': { code: 'BW', currency: 'BWP', symbol: 'P', rate: 0.074 },
  'Eswatini': { code: 'SZ', currency: 'SZL', symbol: 'E', rate: 0.052 },
  'Lesotho': { code: 'LS', currency: 'LSL', symbol: 'L', rate: 0.052 },
  'Namibie': { code: 'NA', currency: 'NAD', symbol: '$', rate: 0.052 },
  'Afrique du Sud': { code: 'ZA', currency: 'ZAR', symbol: 'R', rate: 0.052 },
  'Zambie': { code: 'ZM', currency: 'ZMW', symbol: 'ZK', rate: 0.044 },
  'Zimbabwe': { code: 'ZW', currency: 'ZWL', symbol: '$', rate: 0.003 },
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
