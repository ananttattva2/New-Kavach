export const PIBO_COMPANY_TYPES = [
  'Private Limited Company',
  'Public Limited Company',
  'LLP',
  'Partnership Firm',
  'Proprietorship',
  'One Person Company',
]

export const PIBO_FINANCIAL_YEARS = [
  '2023-24',
  '2024-25',
  '2025-26',
  '2026-27',
  '2027-28',
  '2028-29',
]

export const PIBO_CATEGORIES = ['Producer', 'Importer', 'Brand Owner']

export const MSME_STATUSES = ['MICRO', 'SMALL', 'MEDIUM']

export const MAJOR_ACTIVITIES = ['MANUFACTURING', 'SERVICE']

export const DOCUMENT_TYPES = [
  'GST Certificate',
  'CIN Document',
  'PAN Card',
  'Factory License',
  'EPR Certificate',
  'IEC Certificate',
  'DIC DCSSI Certificate',
]

export const STATE_CITY_OPTIONS = {
  Maharashtra: ['Mumbai', 'Pune', 'Nagpur', 'Nashik'],
  Gujarat: ['Ahmedabad', 'Surat', 'Vadodara', 'Rajkot'],
  Delhi: ['New Delhi'],
  Karnataka: ['Bengaluru', 'Mysuru', 'Hubballi'],
  Telangana: ['Hyderabad', 'Warangal'],
  TamilNadu: ['Chennai', 'Coimbatore', 'Madurai'],
  Haryana: ['Gurugram', 'Faridabad', 'Panipat'],
  Rajasthan: ['Jaipur', 'Udaipur', 'Jodhpur'],
  UttarPradesh: ['Noida', 'Lucknow', 'Kanpur'],
  WestBengal: ['Kolkata', 'Howrah', 'Durgapur'],
}

export const PIBO_STATES = Object.keys(STATE_CITY_OPTIONS)

export const STEP_LABELS = [
  'Company Details',
  'Addresses',
  'Documents',
  'MSME Details',
  'CTE / CTO/CCA',
]
