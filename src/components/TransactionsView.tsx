import { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import {
  ALL_CATEGORIES,
  ALL_PAYMENT_METHODS,
  Expense,
  ExpenseCategory,
  PaymentMethod,
  SortOption,
} from '../types/expense';
import {
  formatCurrency,
  formatDisplayDate,
  formatMonthKey,
} from '../utils/formatters';

interface TransactionsViewProps {
  expenses: Expense[];
  selectedMonth: string;
  initialCategoryFilter: ExpenseCategory | 'all';
  onClearInitialCategoryFilter: () => void;
  onEditExpense: (expense: Expense) => void;
  onDeleteExpense: (expense: Expense) => void;
  onBulkDeleteExpenses: (ids: string[]) => void;
  onAddExpense: () => void;
}

export function TransactionsView({
  expenses,
  selectedMonth,
  initialCategoryFilter,
  onClearInitialCategoryFilter,
  onEditExpense,
  onDeleteExpense,
  onBulkDeleteExpenses,
  onAddExpense,
}: TransactionsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<ExpenseCategory | 'all'>(
    initialCategoryFilter
  );
  const [paymentFilter, setPaymentFilter] = useState<PaymentMethod | 'all'>('all');
  const [sortBy, setSortBy] = useState<SortOption>(SortOption.DateDesc);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const activeCategory =
    initialCategoryFilter !== 'all' ? initialCategoryFilter : categoryFilter;

  const handleCategoryChange = (value: ExpenseCategory | 'all') => {
    onClearInitialCategoryFilter();
    setCategoryFilter(value);
  };

  const filteredExpenses = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const matched = expenses.filter((exp) => {
      if (activeCategory !== 'all' && exp.category !== activeCategory) {
        return false;
      }
      if (paymentFilter !== 'all' && exp.paymentMethod !== paymentFilter) {
        return false;
      }
      if (query) {
        const haystack =
          `${exp.title} ${exp.notes} ${exp.category} ${exp.paymentMethod}`.toLowerCase();
        if (!haystack.includes(query)) {
          return false;
        }
      }
      return true;
    });

    return [...matched].sort((a, b) => {
      switch (sortBy) {
        case SortOption.DateAsc:
          return a.date.localeCompare(b.date);
        case SortOption.AmountDesc:
          return b.amount - a.amount;
        case SortOption.AmountAsc:
          return a.amount - b.amount;
        case SortOption.DateDesc:
        default:
          if (b.date !== a.date) return b.date.localeCompare(a.date);
          return b.createdAt.localeCompare(a.createdAt);
      }
    });
  }, [expenses, activeCategory, paymentFilter, searchQuery, sortBy]);

  const filteredTotal = useMemo(
    () => filteredExpenses.reduce((sum, e) => sum + e.amount, 0),
    [filteredExpenses]
  );

  const filteredAverage =
    filteredExpenses.length > 0 ? filteredTotal / filteredExpenses.length : 0;

  const visibleSelectedIds = useMemo(() => {
    const visibleSet = new Set(filteredExpenses.map((e) => e.id));
    return Array.from(selectedIds).filter((id) => visibleSet.has(id));
  }, [selectedIds, filteredExpenses]);

  const allVisibleSelected =
    filteredExpenses.length > 0 &&
    visibleSelectedIds.length === filteredExpenses.length;

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredExpenses.map((e) => e.id)));
    }
  };

  const toggleSelectRow = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    activeCategory !== 'all' ||
    paymentFilter !== 'all';

  const clearFilters = () => {
    setSearchQuery('');
    setCategoryFilter('all');
    setPaymentFilter('all');
    onClearInitialCategoryFilter();
  };

  const handleBulkDelete = () => {
    if (visibleSelectedIds.length === 0) return;
    onBulkDeleteExpenses(visibleSelectedIds);
    setSelectedIds(new Set());
  };

  return (
    <div className="space-y-5">
      {/* Compact 3-Metric Summary Strip */}
      <section
        aria-label="Filtered ledger metrics"
        className="bg-[#121821] border border-slate-800/90 rounded-lg grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-800/90"
      >
        <div className="px-5 py-4">
          <p className="text-xs text-slate-400">Filtered total</p>
          <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-50">
            {formatCurrency(filteredTotal)}
          </p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs text-slate-400">Matching entries</p>
          <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-50">
            {filteredExpenses.length}
          </p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs text-slate-400">Average entry</p>
          <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-50">
            {formatCurrency(filteredAverage)}
          </p>
        </div>
      </section>

      {/* Filter & Search Toolbar */}
      <section
        aria-label="Filter transactions"
        className="bg-[#121821] border border-slate-800/90 rounded-lg p-4 space-y-3"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title, notes, or category..."
              aria-label="Search transactions"
              className="w-full h-10 rounded-md border border-slate-700/90 bg-[#0B0F14] pl-9 pr-9 text-sm text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/25"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-100 rounded"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filter by category"
              value={activeCategory}
              onChange={(e) =>
                handleCategoryChange(e.target.value as ExpenseCategory | 'all')
              }
              className="w-full h-10 rounded-md border border-slate-700/90 bg-[#0B0F14] px-3 text-sm text-slate-100 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/25"
            >
              <option value="all">All categories</option>
              {ALL_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter by payment method"
              value={paymentFilter}
              onChange={(e) =>
                setPaymentFilter(e.target.value as PaymentMethod | 'all')
              }
              className="w-full h-10 rounded-md border border-slate-700/90 bg-[#0B0F14] px-3 text-sm text-slate-100 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/25"
            >
              <option value="all">All payments</option>
              {ALL_PAYMENT_METHODS.map((method) => (
                <option key={method} value={method}>
                  {method}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Sort transactions"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="w-full h-10 rounded-md border border-slate-700/90 bg-[#0B0F14] px-3 text-sm text-slate-100 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/25"
            >
              <option value={SortOption.DateDesc}>Newest first</option>
              <option value={SortOption.DateAsc}>Oldest first</option>
              <option value={SortOption.AmountDesc}>Highest amount</option>
              <option value={SortOption.AmountAsc}>Lowest amount</option>
            </select>
          </div>
        </div>

        {(hasActiveFilters || visibleSelectedIds.length > 0) && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2.5 border-t border-slate-800/80 text-xs">
            <div>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="font-medium text-blue-400 hover:text-blue-300 hover:underline whitespace-nowrap"
                >
                  Clear active filters
                </button>
              )}
            </div>

            {visibleSelectedIds.length > 0 && (
              <div className="flex items-center gap-3">
                <span className="font-medium text-slate-300">
                  {visibleSelectedIds.length} selected
                </span>
                <button
                  type="button"
                  onClick={handleBulkDelete}
                  className="inline-flex items-center gap-1.5 rounded-md bg-rose-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-500 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Delete selected</span>
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Main Ledger Table */}
      <section className="bg-[#121821] border border-slate-800/90 rounded-lg overflow-hidden">
        {expenses.length === 0 ? (
          <div className="px-6 py-16 text-center space-y-3">
            <p className="text-base font-semibold text-slate-100">
              No expenses recorded for {formatMonthKey(selectedMonth)}
            </p>
            <p className="text-sm text-slate-400 max-w-md mx-auto">
              Start recording transactions to view your ledger, filter by category, and export reports.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={onAddExpense}
                className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-500 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
              >
                <Plus className="h-4 w-4" />
                <span>Add First Expense</span>
              </button>
            </div>
          </div>
        ) : filteredExpenses.length === 0 ? (
          <div className="px-6 py-16 text-center space-y-3">
            <p className="text-base font-semibold text-slate-100">
              No matching transactions
            </p>
            <p className="text-sm text-slate-400 max-w-md mx-auto">
              Adjust your search terms or active category and payment filters to see entries.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center rounded-md border border-slate-700 bg-[#0B0F14] px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                Clear filters
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800/90 bg-[#171F2B] text-xs font-medium text-slate-400">
                  <th className="py-3 pl-5 pr-2 w-10">
                    <input
                      type="checkbox"
                      checked={allVisibleSelected}
                      onChange={toggleSelectAll}
                      aria-label="Select all visible transactions"
                      className="h-4 w-4 rounded border-slate-600 bg-[#0B0F14] text-blue-600 focus:ring-blue-500 cursor-pointer"
                    />
                  </th>
                  <th className="py-3 px-3">Date</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Payment</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 pl-4 pr-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 text-sm">
                {filteredExpenses.map((expense) => {
                  const isChecked = selectedIds.has(expense.id);
                  return (
                    <tr
                      key={expense.id}
                      className={`transition-colors ${
                        isChecked ? 'bg-blue-950/30' : 'hover:bg-[#171F2B]'
                      }`}
                    >
                      <td className="py-3 pl-5 pr-2">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleSelectRow(expense.id)}
                          aria-label={`Select ${expense.title}`}
                          className="h-4 w-4 rounded border-slate-600 bg-[#0B0F14] text-blue-600 focus:ring-blue-500 cursor-pointer"
                        />
                      </td>
                      <td className="py-3 px-3 font-mono text-xs tabular-nums text-slate-400 whitespace-nowrap">
                        {formatDisplayDate(expense.date)}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-medium text-slate-100">
                          {expense.title}
                        </p>
                        {expense.notes && (
                          <p className="text-xs text-slate-400 truncate max-w-sm">
                            {expense.notes}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-300 whitespace-nowrap">
                        {expense.category}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-400 whitespace-nowrap">
                        {expense.paymentMethod}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-medium tabular-nums text-slate-50 whitespace-nowrap">
                        {formatCurrency(expense.amount)}
                      </td>
                      <td className="py-3 pl-4 pr-6 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => onEditExpense(expense)}
                            aria-label={`Edit ${expense.title}`}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-slate-400 hover:bg-slate-800 hover:text-slate-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteExpense(expense)}
                            aria-label={`Delete ${expense.title}`}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-slate-400 hover:bg-rose-950/60 hover:text-rose-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
