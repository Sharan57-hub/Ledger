import { FormEvent, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  ALL_CATEGORIES,
  ALL_PAYMENT_METHODS,
  Expense,
  ExpenseCategory,
  ExpenseFormData,
  PaymentMethod,
} from '../types/expense';
import { getTodayIsoDate } from '../utils/formatters';

interface ExpenseModalProps {
  isOpen: boolean;
  editingExpense: Expense | null;
  defaultMonth: string;
  onClose: () => void;
  onSave: (data: {
    title: string;
    amount: number;
    date: string;
    category: ExpenseCategory;
    paymentMethod: PaymentMethod;
    notes: string;
  }) => void;
}

function getInitialDate(defaultMonth: string): string {
  const today = getTodayIsoDate();
  if (defaultMonth === 'all' || today.startsWith(defaultMonth)) {
    return today;
  }
  return `${defaultMonth}-01`;
}

export function ExpenseModal({
  isOpen,
  editingExpense,
  defaultMonth,
  onClose,
  onSave,
}: ExpenseModalProps) {
  const [form, setForm] = useState<ExpenseFormData>({
    title: '',
    amount: '',
    date: getTodayIsoDate(),
    category: ExpenseCategory.FoodDining,
    paymentMethod: PaymentMethod.UPI,
    notes: '',
  });

  const [errors, setErrors] = useState<{
    title?: string;
    amount?: string;
    date?: string;
  }>({});

  useEffect(() => {
    if (!isOpen) return;
    if (editingExpense) {
      setForm({
        title: editingExpense.title,
        amount: editingExpense.amount.toFixed(2),
        date: editingExpense.date,
        category: editingExpense.category,
        paymentMethod: editingExpense.paymentMethod,
        notes: editingExpense.notes,
      });
    } else {
      setForm({
        title: '',
        amount: '',
        date: getInitialDate(defaultMonth),
        category: ExpenseCategory.FoodDining,
        paymentMethod: PaymentMethod.UPI,
        notes: '',
      });
    }
    setErrors({});
  }, [isOpen, editingExpense, defaultMonth]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const nextErrors: { title?: string; amount?: string; date?: string } = {};

    const trimmedTitle = form.title.trim();
    if (!trimmedTitle) {
      nextErrors.title = 'Enter a description for this expense.';
    }

    const parsedAmount = Number(form.amount);
    if (!form.amount.trim() || Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      nextErrors.amount = 'Enter a valid amount greater than 0.';
    }

    if (!form.date) {
      nextErrors.date = 'Select a transaction date.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    onSave({
      title: trimmedTitle,
      amount: Math.round(parsedAmount * 100) / 100,
      date: form.date,
      category: form.category,
      paymentMethod: form.paymentMethod,
      notes: form.notes.trim(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="expense-modal-title"
    >
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full max-w-lg rounded-lg bg-[#121821] border border-slate-800 shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <h2
            id="expense-modal-title"
            className="text-base font-semibold text-slate-50"
          >
            {editingExpense ? 'Edit expense' : 'Add expense'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-slate-400 hover:bg-slate-800 hover:text-slate-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-6 space-y-4">
          <div>
            <label
              htmlFor="expense-title"
              className="block text-xs font-medium text-slate-300 mb-1.5"
            >
              Description
            </label>
            <input
              id="expense-title"
              type="text"
              autoFocus
              value={form.title}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, title: e.target.value }));
                if (errors.title) setErrors((prev) => ({ ...prev, title: undefined }));
              }}
              placeholder="e.g., Fresh Mart Groceries"
              className={`w-full h-10 rounded-md border bg-[#0B0F14] px-3 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 ${
                errors.title
                  ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500/25'
                  : 'border-slate-700 focus:border-blue-500 focus:ring-blue-500/25'
              }`}
            />
            {errors.title && (
              <p className="mt-1 text-xs text-rose-400">{errors.title}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="expense-amount"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Amount (INR)
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono text-sm text-slate-400">
                  ₹
                </span>
                <input
                  id="expense-amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  inputMode="decimal"
                  value={form.amount}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, amount: e.target.value }));
                    if (errors.amount)
                      setErrors((prev) => ({ ...prev, amount: undefined }));
                  }}
                  placeholder="0.00"
                  className={`w-full h-10 rounded-md border bg-[#0B0F14] pl-7 pr-3 font-mono text-sm tabular-nums text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 ${
                    errors.amount
                      ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500/25'
                      : 'border-slate-700 focus:border-blue-500 focus:ring-blue-500/25'
                  }`}
                />
              </div>
              {errors.amount && (
                <p className="mt-1 text-xs text-rose-400">{errors.amount}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="expense-date"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Date
              </label>
              <input
                id="expense-date"
                type="date"
                value={form.date}
                onChange={(e) => {
                  setForm((prev) => ({ ...prev, date: e.target.value }));
                  if (errors.date)
                    setErrors((prev) => ({ ...prev, date: undefined }));
                }}
                className={`w-full h-10 rounded-md border bg-[#0B0F14] px-3 font-mono text-sm tabular-nums text-slate-100 focus:outline-none focus:ring-2 ${
                  errors.date
                    ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500/25'
                    : 'border-slate-700 focus:border-blue-500 focus:ring-blue-500/25'
                }`}
              />
              {errors.date && (
                <p className="mt-1 text-xs text-rose-400">{errors.date}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="expense-category"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Category
              </label>
              <select
                id="expense-category"
                value={form.category}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    category: e.target.value as ExpenseCategory,
                  }))
                }
                className="w-full h-10 rounded-md border border-slate-700 bg-[#0B0F14] px-3 text-sm text-slate-100 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/25"
              >
                {ALL_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="expense-payment"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Payment method
              </label>
              <select
                id="expense-payment"
                value={form.paymentMethod}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    paymentMethod: e.target.value as PaymentMethod,
                  }))
                }
                className="w-full h-10 rounded-md border border-slate-700 bg-[#0B0F14] px-3 text-sm text-slate-100 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/25"
              >
                {ALL_PAYMENT_METHODS.map((method) => (
                  <option key={method} value={method}>
                    {method}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="expense-notes"
              className="block text-xs font-medium text-slate-300 mb-1.5"
            >
              Notes <span className="text-slate-500 font-normal">(optional)</span>
            </label>
            <textarea
              id="expense-notes"
              rows={2}
              value={form.notes}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, notes: e.target.value }))
              }
              placeholder="Add merchant details or receipt memo"
              className="w-full rounded-md border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/25 resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-md border border-slate-700 bg-[#0B0F14] px-4 text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-slate-100 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-10 rounded-md bg-blue-600 px-5 text-sm font-medium text-white hover:bg-blue-500 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#121821]"
            >
              {editingExpense ? 'Save changes' : 'Add expense'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
