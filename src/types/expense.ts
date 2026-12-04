export enum ExpenseCategory {
  Housing = 'Housing',
  FoodDining = 'Food & Dining',
  Transportation = 'Transportation',
  Utilities = 'Utilities',
  Healthcare = 'Healthcare',
  Entertainment = 'Entertainment',
  Shopping = 'Shopping',
  Other = 'Other',
}

export enum PaymentMethod {
  UPI = 'UPI',
  CreditCard = 'Credit Card',
  DebitCard = 'Debit Card',
  BankTransfer = 'Bank Transfer',
  Cash = 'Cash',
}

export enum ActiveView {
  Overview = 'overview',
  Transactions = 'transactions',
  Budgets = 'budgets',
}

export enum SortOption {
  DateDesc = 'date_desc',
  DateAsc = 'date_asc',
  AmountDesc = 'amount_desc',
  AmountAsc = 'amount_asc',
}

export interface Expense {
  id: string;
  title: string;
  amount: number;
  date: string; // YYYY-MM-DD
  category: ExpenseCategory;
  paymentMethod: PaymentMethod;
  notes: string;
  createdAt: string;
}

export interface ExpenseFormData {
  title: string;
  amount: string;
  date: string;
  category: ExpenseCategory;
  paymentMethod: PaymentMethod;
  notes: string;
}

export interface BudgetConfig {
  monthlyLimit: number;
  categoryLimits: Record<ExpenseCategory, number>;
}

export const ALL_CATEGORIES: ExpenseCategory[] = [
  ExpenseCategory.Housing,
  ExpenseCategory.FoodDining,
  ExpenseCategory.Transportation,
  ExpenseCategory.Utilities,
  ExpenseCategory.Healthcare,
  ExpenseCategory.Entertainment,
  ExpenseCategory.Shopping,
  ExpenseCategory.Other,
];

export const ALL_PAYMENT_METHODS: PaymentMethod[] = [
  PaymentMethod.UPI,
  PaymentMethod.CreditCard,
  PaymentMethod.DebitCard,
  PaymentMethod.BankTransfer,
  PaymentMethod.Cash,
];

export const CATEGORY_COLORS: Record<ExpenseCategory, string> = {
  [ExpenseCategory.Housing]: '#3B82F6',
  [ExpenseCategory.FoodDining]: '#38BDF8',
  [ExpenseCategory.Transportation]: '#94A3B8',
  [ExpenseCategory.Utilities]: '#F59E0B',
  [ExpenseCategory.Healthcare]: '#34D399',
  [ExpenseCategory.Entertainment]: '#A78BFA',
  [ExpenseCategory.Shopping]: '#FB7185',
  [ExpenseCategory.Other]: '#64748B',
};
