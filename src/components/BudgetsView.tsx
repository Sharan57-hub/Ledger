import { useMemo, useState } from 'react';
import { Check, Pencil, X } from 'lucide-react';
import {
  ALL_CATEGORIES,
  BudgetConfig,
  Expense,
  ExpenseCategory,
} from '../types/expense';
import { formatCurrency, formatMonthKey } from '../utils/formatters';

interface BudgetsViewProps {
  periodExpenses: Expense[];
  selectedMonth: string;
  budgetConfig: BudgetConfig;
  onUpdateMonthlyLimit: (newLimit: number) => void;
  onUpdateCategoryLimit: (category: ExpenseCategory, newLimit: number) => void;
}

export function BudgetsView({
  periodExpenses,
  selectedMonth,
  budgetConfig,
  onUpdateMonthlyLimit,
  onUpdateCategoryLimit,
}: BudgetsViewProps) {
  const [editingOverall, setEditingOverall] = useState(false);
  const [overallDraft, setOverallDraft] = useState(
    String(budgetConfig.monthlyLimit)
  );
  const [editingCategory, setEditingCategory] =
    useState<ExpenseCategory | null>(null);
  const [categoryDraft, setCategoryDraft] = useState('');

  const totalSpent = useMemo(
    () => periodExpenses.reduce((sum, e) => sum + e.amount, 0),
    [periodExpenses]
  );

  const spentByCategory = useMemo(() => {
    const map = new Map<ExpenseCategory, number>();
    for (const exp of periodExpenses) {
      map.set(exp.category, (map.get(exp.category) ?? 0) + exp.amount);
    }
    return map;
  }, [periodExpenses]);

  const allocatedSum = useMemo(
    () =>
      ALL_CATEGORIES.reduce(
        (sum, cat) => sum + (budgetConfig.categoryLimits[cat] ?? 0),
        0
      ),
    [budgetConfig]
  );

  const overallRatio =
    budgetConfig.monthlyLimit > 0 ? totalSpent / budgetConfig.monthlyLimit : 0;
  const overallClamped = Math.min(overallRatio, 1);

  const saveOverallLimit = () => {
    const parsed = Number(overallDraft);
    if (!Number.isNaN(parsed) && parsed > 0) {
      onUpdateMonthlyLimit(Math.round(parsed * 100) / 100);
      setEditingOverall(false);
    }
  };

  const startEditCategory = (cat: ExpenseCategory) => {
    setEditingCategory(cat);
    setCategoryDraft(String(budgetConfig.categoryLimits[cat] ?? 0));
  };

  const saveCategoryLimit = (cat: ExpenseCategory) => {
    const parsed = Number(categoryDraft);
    if (!Number.isNaN(parsed) && parsed >= 0) {
      onUpdateCategoryLimit(cat, Math.round(parsed * 100) / 100);
      setEditingCategory(null);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Column: Overall Monthly Budget Summary */}
      <section className="lg:col-span-4 bg-[#121821] border border-slate-800/90 rounded-lg p-6 space-y-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-50">
              Monthly target
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {formatMonthKey(selectedMonth)}
            </p>
          </div>
          {!editingOverall && (
            <button
              type="button"
              onClick={() => {
                setOverallDraft(String(budgetConfig.monthlyLimit));
                setEditingOverall(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-[#0B0F14] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>Edit</span>
            </button>
          )}
        </div>

        {editingOverall ? (
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono text-sm text-slate-400">
                ₹
              </span>
              <input
                type="number"
                min="1"
                step="100"
                value={overallDraft}
                onChange={(e) => setOverallDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') saveOverallLimit();
                  if (e.key === 'Escape') setEditingOverall(false);
                }}
                aria-label="Monthly budget target in INR"
                autoFocus
                className="h-10 w-full rounded-md border border-blue-500 bg-[#0B0F14] pl-7 pr-3 font-mono text-sm tabular-nums text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/25"
              />
            </div>
            <button
              type="button"
              onClick={saveOverallLimit}
              aria-label="Save monthly budget"
              className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-blue-600 text-white hover:bg-blue-500 transition-colors"
            >
              <Check className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setEditingOverall(false)}
              aria-label="Cancel editing monthly budget"
              className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-slate-700 text-slate-300 hover:bg-slate-800 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div>
            <p className="font-mono text-3xl font-semibold tabular-nums text-slate-50 tracking-tight">
              {formatCurrency(budgetConfig.monthlyLimit)}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {budgetConfig.monthlyLimit - totalSpent >= 0
                ? `${formatCurrency(budgetConfig.monthlyLimit - totalSpent)} remaining`
                : `${formatCurrency(totalSpent - budgetConfig.monthlyLimit)} over target`}
            </p>
          </div>
        )}

        <div className="space-y-2">
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className={`h-full rounded-full origin-left transition-transform duration-200 ${
                overallRatio > 1
                  ? 'bg-rose-500'
                  : overallRatio >= 0.85
                    ? 'bg-amber-500'
                    : 'bg-blue-500'
              }`}
              style={{ transform: `scaleX(${overallClamped})` }}
            />
          </div>
          <div className="flex items-center justify-between text-xs font-mono tabular-nums text-slate-400">
            <span>{Math.round(overallRatio * 100)}% utilized</span>
            <span>{formatCurrency(totalSpent)} spent</span>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-800/90 space-y-3 text-sm">
          <div className="flex items-baseline justify-between">
            <span className="text-xs text-slate-400">Category allocations</span>
            <span className="font-mono text-xs font-medium tabular-nums text-slate-200">
              {formatCurrency(allocatedSum)}
            </span>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-xs text-slate-400">Unallocated buffer</span>
            <span
              className={`font-mono text-xs font-medium tabular-nums ${
                budgetConfig.monthlyLimit - allocatedSum < 0
                  ? 'text-amber-400'
                  : 'text-slate-200'
              }`}
            >
              {formatCurrency(budgetConfig.monthlyLimit - allocatedSum)}
            </span>
          </div>
        </div>
      </section>

      {/* Right Column: Category Budgets Table */}
      <section className="lg:col-span-8 bg-[#121821] border border-slate-800/90 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800/90">
          <h2 className="text-base font-semibold text-slate-50">
            Category limits
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Set monthly rupee caps for each category to catch overruns early
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800/90 bg-[#171F2B] text-xs font-medium text-slate-400">
                <th className="py-3 pl-6 pr-4">Category</th>
                <th className="py-3 px-4 text-right">Spent</th>
                <th className="py-3 px-4 text-right">Limit</th>
                <th className="py-3 px-4 w-44">Progress</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 pl-4 pr-6 text-right">Edit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-sm">
              {ALL_CATEGORIES.map((category) => {
                const spent = spentByCategory.get(category) ?? 0;
                const limit = budgetConfig.categoryLimits[category] ?? 0;
                const ratio = limit > 0 ? spent / limit : spent > 0 ? 1.5 : 0;
                const clamped = Math.min(ratio, 1);
                const isOver = limit > 0 ? spent > limit : spent > 0;
                const isNear = !isOver && ratio >= 0.85;
                const isEditing = editingCategory === category;

                const statusLabel = isOver
                  ? 'Over budget'
                  : isNear
                    ? 'Near limit'
                    : 'On track';

                const statusTextClass = isOver
                  ? 'text-rose-400 font-medium'
                  : isNear
                    ? 'text-amber-400 font-medium'
                    : 'text-emerald-400';

                const barClass = isOver
                  ? 'bg-rose-500'
                  : isNear
                    ? 'bg-amber-500'
                    : 'bg-blue-500';

                return (
                  <tr
                    key={category}
                    className="hover:bg-[#171F2B] transition-colors"
                  >
                    <td className="py-3.5 pl-6 pr-4 font-medium text-slate-100 whitespace-nowrap">
                      {category}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-100 whitespace-nowrap">
                      {formatCurrency(spent)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-400 whitespace-nowrap">
                      {isEditing ? (
                        <input
                          type="number"
                          min="0"
                          step="100"
                          value={categoryDraft}
                          onChange={(e) => setCategoryDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') saveCategoryLimit(category);
                            if (e.key === 'Escape') setEditingCategory(null);
                          }}
                          aria-label={`${category} monthly limit`}
                          autoFocus
                          className="h-9 w-28 rounded-md border border-blue-500 bg-[#0B0F14] px-2.5 text-right font-mono text-sm tabular-nums text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/25"
                        />
                      ) : (
                        formatCurrency(limit)
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800">
                          <div
                            className={`h-full rounded-full origin-left transition-transform duration-200 ${barClass}`}
                            style={{ transform: `scaleX(${clamped})` }}
                          />
                        </div>
                        <span className="font-mono text-xs tabular-nums text-slate-400 w-10 text-right">
                          {limit > 0 ? `${Math.round(ratio * 100)}%` : '—'}
                        </span>
                      </div>
                    </td>
                    <td className={`py-3.5 px-4 text-xs whitespace-nowrap ${statusTextClass}`}>
                      {statusLabel}
                    </td>
                    <td className="py-3.5 pl-4 pr-6 text-right whitespace-nowrap">
                      {isEditing ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => saveCategoryLimit(category)}
                            aria-label={`Save ${category} limit`}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-md bg-blue-600 text-white hover:bg-blue-500"
                          >
                            <Check className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingCategory(null)}
                            aria-label={`Cancel editing ${category} limit`}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-slate-700 text-slate-300 hover:bg-slate-800"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => startEditCategory(category)}
                          aria-label={`Edit ${category} limit`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-md text-slate-400 hover:bg-slate-800 hover:text-slate-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
