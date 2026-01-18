
export type TransactionType = 'Operational' | 'Capital';

export interface Transaction {
  id: string;
  date: string; // ISO string YYYY-MM-DD
  time?: string; // HH:mm format
  value: number; // Represents Amount in Rand
  type: TransactionType;
  category: string;
  location: string; // Composite string (Branch - Cost Center)
  
  // Granular Financial Data
  block?: string; // Mapped to Cost Center / GL Code
  suburb?: string; // Mapped to Department
  town?: string; // Mapped to Branch/City
  province?: string; // Region
  country?: string;
}

export interface BranchProfile {
  branchName: string; // was stationName
  country: string;
  province: string;
  town: string;
  departments: string[]; // was suburbs
  costCenters: string[]; // was blocks (GL Codes)
}

export type TimePeriod = 'day' | 'month' | 'quarter' | 'semester' | 'year' | 'all';

export interface KPI {
  totalCapitalSpend: number;
  totalOperationalSpend: number;
  totalSpend: number;
  efficiencyScore: number;
  capitalTrend: number;
  operationalTrend: number;
  overallTrend: number;
}

export const CAPITAL_CATEGORIES = ['IT Equipment', 'Vehicles', 'Real Estate', 'Software Licenses', 'Machinery', 'Office Furniture', 'Renovations'];
export const OPERATIONAL_CATEGORIES = ['Salaries', 'Marketing', 'Utilities', 'Travel', 'Maintenance', 'Consulting', 'Logistics', 'R&D', 'Legal'];
