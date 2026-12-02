import { LanguageCode } from '../types/finance';

const KM_STRINGS: Record<string, string> = {
  appName: 'BORINA PERSONAL FINANCE PRO',
  shortTagline:
    'កម្មវិធីគ្រប់គ្រងហិរញ្ញវត្ថុផ្ទាល់ខ្លួនជាភាសាខ្មែរ ប្រើបានលើទូរសព្ទ និងកុំព្យូទ័រ។',
  signIn: 'ចូលគណនី',
  signUp: 'បង្កើតគណនីថ្មី',
  resetPassword: 'កំណត់ពាក្យសម្ងាត់ឡើងវិញ',
  forgotPassword: 'ភ្លេចពាក្យសម្ងាត់?',
  emailLabel: 'អ៊ីមែល',
  passwordLabel: 'ពាក្យសម្ងាត់',
  displayNameLabel: 'ឈ្មោះពេញ',
  currencyLabel: 'រូបិយប័ណ្ណគោល',
  continueWithGoogle: 'បន្តជាមួយ Google',
  sendResetLink: 'ផ្ញើតំណភ្ជាប់កំណត់ពាក្យសម្ងាត់',
  signOut: 'ចាកចេញ',
  installApp: 'ដំឡើងកម្មវិធី',
  installIOS: 'ដំឡើងលើ iPhone/iPad',
  navDashboard: 'ផ្ទាំងគ្រប់គ្រង',
  navTransactions: 'ប្រតិបត្តិការ',
  navFuel: 'ចំណាយថ្លៃសាំង',
  navDaily: 'ចំណាយប្រចាំថ្ងៃ',
  navTravel: 'ចំណាយដើរលេង',
  navIncome: 'ចំណូលបន្ថែម',
  navSalary: 'ប្រាក់ខែប្រចាំខែ',
  navBudgets: 'ថវិកាប្រចាំខែ',
  navSavings: 'ប្រាក់សន្សំ',
  navBills: 'វិក្កយបត្រ ទឹក/ភ្លើង',
  navDebts: 'គ្រប់គ្រងបំណុល',
  navReports: 'របាយការណ៍',
  navGuide: 'មេរៀន និងវីដេអូ',
  navSettings: 'ការកំណត់',
  addTransaction: 'កត់ត្រាប្រតិបត្តិការ',
  totalIncome: 'ចំណូលសរុប',
  totalExpenses: 'ចំណាយសរុប',
  availableBalance: 'សមតុល្យនៅសល់',
  totalSavings: 'ប្រាក់សន្សំសរុប',
  monthlyBudget: 'ថវិកាប្រចាំខែ',
  budgetRemaining: 'ថវិកានៅសល់',
  unlimited: 'គ្មានដែនកំណត់',
  save: 'រក្សាទុក',
  cancel: 'បោះបង់',
  delete: 'លុប',
  privacyNotice:
    'ទិន្នន័យឯកជនសម្រាប់តែគណនីរបស់អ្នក។ Admin មិនអាចមើលលុយ និងប្រតិបត្តិការរបស់អ្នកបានទេ។',
};

export const TRANSLATIONS: Record<LanguageCode, Record<string, string>> = {
  km: KM_STRINGS,
  en: KM_STRINGS,
};

export function t(_lang: LanguageCode, key: string): string {
  return KM_STRINGS[key] ?? key;
}

const VALUE_LABELS_KM: Record<string, string> = {
  // Fuel vehicles
  'Car Fuel': 'សាំងឡាន',
  'Motorcycle Fuel': 'សាំងម៉ូតូ',
  'Other Vehicle Fuel': 'សាំងយានយន្តផ្សេងៗ',
  Fuel: 'ថ្លៃសាំង',
  // Daily & shopping
  Food: 'អាហារ',
  Drinks: 'ភេសជ្ជៈ',
  Coffee: 'កាហ្វេ',
  Shopping: 'ទិញទំនិញ',
  Transportation: 'ថ្លៃធ្វើដំណើរ',
  'Personal Care': 'ថែទាំផ្ទាល់ខ្លួន',
  Household: 'សម្ភារៈប្រើប្រាស់ក្នុងផ្ទះ',
  Entertainment: 'កម្សាន្ត',
  'Other Expenses': 'ចំណាយផ្សេងៗ',
  // Travel
  Hotel: 'សណ្ឋាគារ',
  Other: 'ផ្សេងៗ',
  // Bills
  Electricity: 'អគ្គិសនី',
  Water: 'ទឹកស្អាត',
  Internet: 'អ៊ីនធឺណិត',
  Phone: 'ទូរសព្ទ',
  Rent: 'ថ្លៃជួល',
  Subscriptions: 'ការជាវសេវាកម្ម',
  // Income
  'Business Income': 'ចំណូលពីការលក់ / អាជីវកម្ម',
  Commission: 'កម្រៃជើងសារ',
  Freelance: 'ការងារក្រៅម៉ោង',
  'Online Income': 'ចំណូលអនឡាញ',
  'Investment Income': 'ចំណូលវិនិយោគ',
  Gifts: 'អំណោយ',
  'Other Income': 'ចំណូលផ្សេងៗ',
  'Monthly Salary': 'ប្រាក់ខែប្រចាំខែ',
  'Auto Salary': 'ប្រាក់ខែស្វ័យប្រវត្តិ',
  // Payment methods
  Cash: 'លុយសុទ្ធ',
  'ABA Bank': 'ធនាគារ ABA',
  ACLEDA: 'ធនាគារ អេស៊ីលីដា',
  Wing: 'វីង (Wing)',
  Card: 'កាតធនាគារ',
  // Modules / scopes / statuses
  'Account Transfer': 'ផ្ទេរប្រាក់រវាងគណនី',
  'Emergency Fund': 'ប្រាក់បម្រុងបន្ទាន់',
  'Savings Transfer': 'ផ្ទេរប្រាក់សន្សំ',
  'Recurring Bill': 'វិក្កយបត្រប្រចាំខែ',
  'Overall Monthly Budget': 'ថវិកាសរុបប្រចាំខែ',
  'Daily Expenses': 'ចំណាយប្រចាំថ្ងៃ',
  overall: 'ថវិកាសរុប',
  fuel: 'ថ្លៃសាំង',
  daily: 'ចំណាយប្រចាំថ្ងៃ',
  category: 'តាមប្រភេទ',
  unpaid: 'មិនទាន់សង',
  partial: 'សងបានខ្លះ',
  paid: 'សងរួចរាល់',
  expense: 'ចំណាយ',
  income: 'ចំណូល',
  transfer: 'ផ្ទេរប្រាក់',
  deposit: 'ដាក់ប្រាក់សន្សំ',
  withdraw: 'ដកប្រាក់សន្សំ',
};

export function kmLabel(value: string): string {
  return VALUE_LABELS_KM[value] ?? value;
}
