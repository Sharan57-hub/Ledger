import { useEffect, useMemo, useRef, useState } from 'react';
import { Download, RotateCcw } from 'lucide-react';
import { BudgetsView } from './components/BudgetsView';
import { ConfirmModal } from './components/ConfirmModal';
import { ExpenseModal } from './components/ExpenseModal';
import { OverviewView } from './components/OverviewView';
import { Toast, ToastMessage } from './components/Toast';
import { TopNav } from './components/TopNav';
import { TransactionsView } from './components/TransactionsView';
import { DEFAULT_BUDGET_CONFIG, INITIAL_EXPENSES } from './data/seedData';
import {
  ActiveView,
  BudgetConfig,
  Expense,
  ExpenseCategory,
  PaymentMethod,
} from './types/expense';
import {
  exportExpensesToCsv,
  formatMonthKey,
  getMonthKeyFromDate,
} from './utils/formatters';

const STORAGE_EXPENSES_KEY = 'ledger_expenses_inr_v1';
const STORAGE_BUDGET_KEY = 'ledger_budget_inr_v1';

function loadStoredExpenses(): Expense[] {
  try {
    const raw = localStorage.getItem(STORAGE_EXPENSES_KEY);
    if (!raw) return INITIAL_EXPENSES;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed;
    }
    return INITIAL_EXPENSES;
  } catch {
    return INITIAL_EXPENSES;
  }
}

function loadStoredBudget(): BudgetConfig {
  try {
    const raw = localStorage.getItem(STORAGE_BUDGET_KEY);
    if (!raw) return DEFAULT_BUDGET_CONFIG;
    const parsed = JSON.parse(raw) as Partial<BudgetConfig>;
    if (
      typeof parsed.monthlyLimit === 'number' &&
      parsed.categoryLimits &&
      typeof parsed.categoryLimits === 'object'
    ) {
      return {
        monthlyLimit: parsed.monthlyLimit,
        categoryLimits: {
          ...DEFAULT_BUDGET_CONFIG.categoryLimits,
          ...parsed.categoryLimits,
        },
      };
    }
    return DEFAULT_BUDGET_CONFIG;
  } catch {
    return DEFAULT_BUDGET_CONFIG;
  }
}

export default function App() {
  const [expenses, setExpenses] = useState<Expense[]>(loadStoredExpenses);
  const [budgetConfig, setBudgetConfig] = useState<BudgetConfig>(loadStoredBudget);
  const [activeView, setActiveView] = useState<ActiveView>(ActiveView.Overview);

  const availableMonths = useMemo(() => {
    const months = new Set<string>();
    for (const exp of expenses) {
      months.add(getMonthKeyFromDate(exp.date));
    }
    return Array.from(months).sort((a, b) => b.localeCompare(a));
  }, [expenses]);

  const [selectedMonth, setSelectedMonth] = useState<string>(() => {
    const initial = loadStoredExpenses();
    const months = Array.from(
      new Set(initial.map((e) => getMonthKeyFromDate(e.date)))
    ).sort((a, b) => b.localeCompare(a));
    return months[0] ?? 'all';
  });

  const [drilldownCategory, setDrilldownCategory] = useState<
    ExpenseCategory | 'all'
  >('all');

  // Modal states
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Expense | null>(null);
  const [pendingBulkDeleteIds, setPendingBulkDeleteIds] = useState<
    string[] | null
  >(null);
  const [resetModalOpen, setResetModalOpen] = useState(false);

  // Toast state
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = (text: string, onUndo?: () => void) => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    const id = Date.now();
    setToast({ id, text, onUndo });
    toastTimerRef.current = window.setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 5000);
  };

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_EXPENSES_KEY, JSON.stringify(expenses));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [expenses]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_BUDGET_KEY, JSON.stringify(budgetConfig));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [budgetConfig]);

  const effectiveSelectedMonth =
    selectedMonth !== 'all' &&
    availableMonths.length > 0 &&
    !availableMonths.includes(selectedMonth)
      ? availableMonths[0]
      : selectedMonth;

  const periodExpenses = useMemo(() => {
    if (effectiveSelectedMonth === 'all') return expenses;
    return expenses.filter(
      (e) => getMonthKeyFromDate(e.date) === effectiveSelectedMonth
    );
  }, [expenses, effectiveSelectedMonth]);

  // CRUD handlers
  const handleOpenCreateModal = () => {
    setEditingExpense(null);
    setExpenseModalOpen(true);
  };

  const handleOpenEditModal = (expense: Expense) => {
    setEditingExpense(expense);
    setExpenseModalOpen(true);
  };

  const handleSaveExpense = (data: {
    title: string;
    amount: number;
    date: string;
    category: ExpenseCategory;
    paymentMethod: PaymentMethod;
    notes: string;
  }) => {
    if (editingExpense) {
      setExpenses((prev) =>
        prev.map((item) =>
          item.id === editingExpense.id
            ? {
                ...item,
                ...data,
              }
            : item
        )
      );
      showToast(`Updated "${data.title}"`);
    } else {
      const newExpense: Expense = {
        id: `exp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        ...data,
        createdAt: new Date().toISOString(),
      };
      setExpenses((prev) => [newExpense, ...prev]);

      const addedMonth = getMonthKeyFromDate(data.date);
      if (effectiveSelectedMonth !== 'all' && effectiveSelectedMonth !== addedMonth) {
        setSelectedMonth(addedMonth);
      }
      showToast(`Added "${data.title}"`);
    }

    setExpenseModalOpen(false);
    setEditingExpense(null);
  };

  const handleConfirmSingleDelete = () => {
    if (!pendingDelete) return;
    const deleted = pendingDelete;
    setExpenses((prev) => prev.filter((item) => item.id !== deleted.id));
    setPendingDelete(null);
    showToast(`Deleted "${deleted.title}"`, () => {
      setExpenses((prev) => [deleted, ...prev]);
    });
  };

  const handleConfirmBulkDelete = () => {
    if (!pendingBulkDeleteIds || pendingBulkDeleteIds.length === 0) return;
    const idSet = new Set(pendingBulkDeleteIds);
    const removedItems = expenses.filter((item) => idSet.has(item.id));
    setExpenses((prev) => prev.filter((item) => !idSet.has(item.id)));
    setPendingBulkDeleteIds(null);
    showToast(
      `Deleted ${removedItems.length} ${
        removedItems.length === 1 ? 'transaction' : 'transactions'
      }`,
      () => {
        setExpenses((prev) => [...removedItems, ...prev]);
      }
    );
  };

  const handleUpdateMonthlyLimit = (newLimit: number) => {
    setBudgetConfig((prev) => ({ ...prev, monthlyLimit: newLimit }));
    showToast('Updated monthly budget target');
  };

  const handleUpdateCategoryLimit = (
    category: ExpenseCategory,
    newLimit: number
  ) => {
    setBudgetConfig((prev) => ({
      ...prev,
      categoryLimits: {
        ...prev.categoryLimits,
        [category]: newLimit,
      },
    }));
    showToast(`Updated ${category} budget limit`);
  };

  const handleResetDemoData = () => {
    setExpenses(INITIAL_EXPENSES);
    setBudgetConfig(DEFAULT_BUDGET_CONFIG);
    setSelectedMonth('2026-12');
    setDrilldownCategory('all');
    setResetModalOpen(false);
    showToast('Restored sample ledger data');
  };

  const handleExportCsv = () => {
    const slug =
      effectiveSelectedMonth === 'all' ? 'all-time' : effectiveSelectedMonth;
    exportExpensesToCsv(periodExpenses, `ledger-expenses-${slug}.csv`);
    showToast(`Exported ${periodExpenses.length} entries to CSV`);
  };

  const handleViewAllTransactions = (categoryFilter?: ExpenseCategory) => {
    setDrilldownCategory(categoryFilter ?? 'all');
    setActiveView(ActiveView.Transactions);
  };

  return (
    <div className="min-h-screen bg-[#0B0F14] text-slate-100 flex flex-col">
      <TopNav
        activeView={activeView}
        onSelectView={(view) => {
          if (view !== ActiveView.Transactions) {
            setDrilldownCategory('all');
          }
          setActiveView(view);
        }}
        onAddExpense={handleOpenCreateModal}
      />

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-7 lg:py-9 space-y-6">
        {/* Workspace Toolbar: Section Heading + Period Selector + Secondary Utilities */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-slate-800/90">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-50">
              {activeView === ActiveView.Overview && 'Financial overview'}
              {activeView === ActiveView.Transactions && 'Expense ledger'}
              {activeView === ActiveView.Budgets && 'Budget planning'}
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              {formatMonthKey(effectiveSelectedMonth)} ·{' '}
              <span className="font-mono tabular-nums text-slate-300">
                {periodExpenses.length}
              </span>{' '}
              {periodExpenses.length === 1 ? 'record' : 'records'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div
              className="inline-flex items-center gap-1 rounded-lg bg-[#121821] border border-slate-800/90 p-1 overflow-x-auto max-w-full"
              role="group"
              aria-label="Select reporting period"
            >
              {availableMonths.slice(0, 4).map((monthKey) => {
                const active = effectiveSelectedMonth === monthKey;
                return (
                  <button
                    key={monthKey}
                    type="button"
                    onClick={() => setSelectedMonth(monthKey)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                      active
                        ? 'bg-slate-800 text-slate-50'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    {formatMonthKey(monthKey)}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setSelectedMonth('all')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                  effectiveSelectedMonth === 'all'
                    ? 'bg-slate-800 text-slate-50'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                All Time
              </button>
            </div>

            <button
              type="button"
              onClick={handleExportCsv}
              disabled={periodExpenses.length === 0}
              className="inline-flex h-10 items-center gap-2 rounded-md border border-slate-800 bg-[#121821] px-3.5 text-xs font-medium text-slate-200 hover:bg-[#171F2B] hover:border-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              onClick={() => setResetModalOpen(true)}
              aria-label="Reset sample data"
              className="inline-flex h-10 items-center gap-2 rounded-md border border-slate-800 bg-[#121821] px-3.5 text-xs font-medium text-slate-400 hover:bg-[#171F2B] hover:text-slate-100 hover:border-slate-700 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Reset data</span>
            </button>
          </div>
        </div>

        {activeView === ActiveView.Overview && (
          <OverviewView
            allExpenses={expenses}
            periodExpenses={periodExpenses}
            selectedMonth={effectiveSelectedMonth}
            monthlyLimit={budgetConfig.monthlyLimit}
            onEditExpense={handleOpenEditModal}
            onDeleteExpense={(exp) => setPendingDelete(exp)}
            onAddExpense={handleOpenCreateModal}
            onViewAllTransactions={handleViewAllTransactions}
            onEditBudgets={() => setActiveView(ActiveView.Budgets)}
          />
        )}

        {activeView === ActiveView.Transactions && (
          <TransactionsView
            expenses={periodExpenses}
            selectedMonth={effectiveSelectedMonth}
            initialCategoryFilter={drilldownCategory}
            onClearInitialCategoryFilter={() => setDrilldownCategory('all')}
            onEditExpense={handleOpenEditModal}
            onDeleteExpense={(exp) => setPendingDelete(exp)}
            onBulkDeleteExpenses={(ids) => setPendingBulkDeleteIds(ids)}
            onAddExpense={handleOpenCreateModal}
          />
        )}

        {activeView === ActiveView.Budgets && (
          <BudgetsView
            periodExpenses={periodExpenses}
            selectedMonth={effectiveSelectedMonth}
            budgetConfig={budgetConfig}
            onUpdateMonthlyLimit={handleUpdateMonthlyLimit}
            onUpdateCategoryLimit={handleUpdateCategoryLimit}
          />
        )}
      </main>

      {/* Create / Edit Expense Modal */}
      <ExpenseModal
        isOpen={expenseModalOpen}
        editingExpense={editingExpense}
        defaultMonth={effectiveSelectedMonth}
        onClose={() => {
          setExpenseModalOpen(false);
          setEditingExpense(null);
        }}
        onSave={handleSaveExpense}
      />

      {/* Single Delete Confirmation */}
      <ConfirmModal
        isOpen={pendingDelete !== null}
        title="Delete expense"
        description={
          pendingDelete
            ? `Remove "${pendingDelete.title}" from your ledger? You can undo this immediately after deleting.`
            : ''
        }
        confirmLabel="Delete"
        onConfirm={handleConfirmSingleDelete}
        onCancel={() => setPendingDelete(null)}
      />

      {/* Bulk Delete Confirmation */}
      <ConfirmModal
        isOpen={pendingBulkDeleteIds !== null}
        title="Delete selected expenses"
        description={
          pendingBulkDeleteIds
            ? `Remove ${pendingBulkDeleteIds.length} selected ${
                pendingBulkDeleteIds.length === 1 ? 'transaction' : 'transactions'
              } from your ledger?`
            : ''
        }
        confirmLabel="Delete selected"
        onConfirm={handleConfirmBulkDelete}
        onCancel={() => setPendingBulkDeleteIds(null)}
      />

      {/* Reset Demo Data Confirmation */}
      <ConfirmModal
        isOpen={resetModalOpen}
        title="Reset sample data"
        description="Replace your current expenses and budget settings with the default sample dataset? Any custom edits will be overwritten."
        confirmLabel="Reset data"
        onConfirm={handleResetDemoData}
        onCancel={() => setResetModalOpen(false)}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
