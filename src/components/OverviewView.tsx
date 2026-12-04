import { useMemo, useState } from 'react';
import { ArrowRight, Pencil, Plus, Trash2 } from 'lucide-react';
import {
  ALL_CATEGORIES,
  CATEGORY_COLORS,
  Expense,
  ExpenseCategory,
} from '../types/expense';
import {
  formatCompactCurrency,
  formatCurrency,
  formatDisplayDate,
  formatMonthKey,
  formatShortMonth,
  getMonthKeyFromDate,
  getPreviousMonthKey,
} from '../utils/formatters';

interface OverviewViewProps {
  allExpenses: Expense[];
  periodExpenses: Expense[];
  selectedMonth: string;
  monthlyLimit: number;
  onEditExpense: (expense: Expense) => void;
  onDeleteExpense: (expense: Expense) => void;
  onAddExpense: () => void;
  onViewAllTransactions: (categoryFilter?: ExpenseCategory) => void;
  onEditBudgets: () => void;
}

export function OverviewView({
  allExpenses,
  periodExpenses,
  selectedMonth,
  monthlyLimit,
  onEditExpense,
  onDeleteExpense,
  onAddExpense,
  onViewAllTransactions,
  onEditBudgets,
}: OverviewViewProps) {
  const [hoveredMonth, setHoveredMonth] = useState<string | null>(null);

  const totalSpent = useMemo(
    () => periodExpenses.reduce((sum, e) => sum + e.amount, 0),
    [periodExpenses]
  );

  const previousMonthTotal = useMemo(() => {
    const prevKey = getPreviousMonthKey(selectedMonth);
    if (!prevKey) return null;
    const prevItems = allExpenses.filter(
      (e) => getMonthKeyFromDate(e.date) === prevKey
    );
    if (prevItems.length === 0) return null;
    return prevItems.reduce((sum, e) => sum + e.amount, 0);
  }, [allExpenses, selectedMonth]);

  const monthDelta = useMemo(() => {
    if (previousMonthTotal === null || previousMonthTotal === 0) return null;
    return ((totalSpent - previousMonthTotal) / previousMonthTotal) * 100;
  }, [totalSpent, previousMonthTotal]);

  const averageAmount =
    periodExpenses.length > 0 ? totalSpent / periodExpenses.length : 0;

  const effectiveBudget =
    selectedMonth === 'all'
      ? monthlyLimit *
        Math.max(
          1,
          new Set(allExpenses.map((e) => getMonthKeyFromDate(e.date))).size
        )
      : monthlyLimit;

  const remainingBudget = effectiveBudget - totalSpent;
  const budgetRatio = effectiveBudget > 0 ? totalSpent / effectiveBudget : 0;
  const budgetClamped = Math.min(budgetRatio, 1);
  const isOver = budgetRatio > 1;
  const isNear = !isOver && budgetRatio >= 0.85;

  const statusText = isOver
    ? 'Over budget'
    : isNear
      ? 'Near limit'
      : 'On track';

  const statusClass = isOver
    ? 'text-rose-400'
    : isNear
      ? 'text-amber-400'
      : 'text-emerald-400';

  const progressBarClass = isOver
    ? 'bg-rose-500'
    : isNear
      ? 'bg-amber-500'
      : 'bg-blue-500';

  const categoryTotals = useMemo(() => {
    const totals = new Map<ExpenseCategory, number>();
    for (const cat of ALL_CATEGORIES) {
      totals.set(cat, 0);
    }
    for (const exp of periodExpenses) {
      totals.set(exp.category, (totals.get(exp.category) ?? 0) + exp.amount);
    }
    return ALL_CATEGORIES.map((category) => ({
      category,
      amount: totals.get(category) ?? 0,
      share: totalSpent > 0 ? ((totals.get(category) ?? 0) / totalSpent) * 100 : 0,
    }))
      .filter((item) => item.amount > 0)
      .sort((a, b) => b.amount - a.amount);
  }, [periodExpenses, totalSpent]);

  const topCategory = categoryTotals[0] ?? null;

  const monthlySeries = useMemo(() => {
    const map = new Map<string, number>();
    for (const exp of allExpenses) {
      const mk = getMonthKeyFromDate(exp.date);
      map.set(mk, (map.get(mk) ?? 0) + exp.amount);
    }
    const keys = Array.from(map.keys()).sort();
    const recentKeys = keys.slice(-6);
    return recentKeys.map((monthKey) => ({
      monthKey,
      label: formatShortMonth(monthKey),
      fullLabel: formatMonthKey(monthKey),
      total: map.get(monthKey) ?? 0,
    }));
  }, [allExpenses]);

  const maxMonthlyTotal = useMemo(() => {
    const maxData = monthlySeries.reduce((m, item) => Math.max(m, item.total), 0);
    return Math.max(maxData, monthlyLimit, 5000);
  }, [monthlySeries, monthlyLimit]);

  const recentTransactions = useMemo(() => {
    return [...periodExpenses]
      .sort((a, b) => {
        if (b.date !== a.date) return b.date.localeCompare(a.date);
        return b.createdAt.localeCompare(a.createdAt);
      })
      .slice(0, 6);
  }, [periodExpenses]);

  const activeHoveredItem =
    monthlySeries.find((m) => m.monthKey === hoveredMonth) ?? null;

  return (
    <div className="space-y-6">
      {/* Row 1: Focal Hero Summary (Left) + Recent Transactions (Right) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Hero Spending & Budget Balance Panel */}
        <div className="lg:col-span-5 bg-[#121821] border border-slate-800/90 rounded-lg flex flex-col justify-between">
          <div className="p-6 space-y-5">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-xs font-medium text-slate-400">
                Total spent · {formatMonthKey(selectedMonth)}
              </span>
              <span className={`text-xs font-medium whitespace-nowrap ${statusClass}`}>
                {statusText}
              </span>
            </div>

            <div>
              <p className="font-mono text-3xl sm:text-4xl font-semibold tabular-nums text-slate-50 tracking-tight">
                {formatCurrency(totalSpent)}
              </p>
              <p className="mt-1.5 text-xs text-slate-400">
                {remainingBudget >= 0 ? (
                  <>
                    <span className="font-mono tabular-nums text-slate-200 font-medium">
                      {formatCurrency(remainingBudget)}
                    </span>{' '}
                    remaining of{' '}
                    <span className="font-mono tabular-nums">
                      {formatCurrency(effectiveBudget)}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="font-mono tabular-nums text-rose-400 font-medium">
                      {formatCurrency(Math.abs(remainingBudget))}
                    </span>{' '}
                    over{' '}
                    <span className="font-mono tabular-nums">
                      {formatCurrency(effectiveBudget)}
                    </span>{' '}
                    target
                  </>
                )}
              </p>
            </div>

            <div className="space-y-2">
              <div
                className="h-2 w-full overflow-hidden rounded-full bg-slate-800"
                role="progressbar"
                aria-valuenow={Math.round(budgetRatio * 100)}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Budget utilization"
              >
                <div
                  className={`h-full rounded-full origin-left transition-transform duration-200 ${progressBarClass}`}
                  style={{ transform: `scaleX(${budgetClamped})` }}
                />
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono tabular-nums text-slate-400">
                  {Math.round(budgetRatio * 100)}% used
                </span>
                <button
                  type="button"
                  onClick={onEditBudgets}
                  className="font-medium text-blue-400 hover:text-blue-300 hover:underline whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded"
                >
                  Adjust budget
                </button>
              </div>
            </div>
          </div>

          {/* Supporting 2x2 KPI Grid separated by hairlines */}
          <div className="grid grid-cols-2 border-t border-slate-800/90 divide-x divide-slate-800/90">
            <div className="p-5 space-y-1 border-b border-slate-800/90">
              <p className="text-xs text-slate-400">Average expense</p>
              <p className="font-mono text-base font-semibold tabular-nums text-slate-100">
                {formatCurrency(averageAmount)}
              </p>
            </div>
            <div className="p-5 space-y-1 border-b border-slate-800/90">
              <p className="text-xs text-slate-400">Transactions</p>
              <p className="font-mono text-base font-semibold tabular-nums text-slate-100">
                {periodExpenses.length}
              </p>
            </div>
            <div className="p-5 space-y-1">
              <p className="text-xs text-slate-400">Top category</p>
              <p className="text-sm font-semibold text-slate-100 truncate">
                {topCategory ? topCategory.category : 'None'}
              </p>
              {topCategory && (
                <p className="font-mono text-xs tabular-nums text-slate-400">
                  {topCategory.share.toFixed(0)}% of spend
                </p>
              )}
            </div>
            <div className="p-5 space-y-1">
              <p className="text-xs text-slate-400">Prior month</p>
              <p
                className={`font-mono text-sm font-semibold tabular-nums ${
                  monthDelta === null
                    ? 'text-slate-400'
                    : monthDelta > 0
                      ? 'text-rose-400'
                      : 'text-emerald-400'
                }`}
              >
                {monthDelta !== null
                  ? `${monthDelta > 0 ? '+' : ''}${monthDelta.toFixed(1)}%`
                  : '—'}
              </p>
              <p className="text-xs text-slate-500">
                {monthDelta !== null ? 'vs previous month' : 'No prior baseline'}
              </p>
            </div>
          </div>
        </div>

        {/* Recent Transactions Panel above the fold */}
        <div className="lg:col-span-7 bg-[#121821] border border-slate-800/90 rounded-lg flex flex-col overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-slate-800/90">
            <div>
              <h2 className="text-base font-semibold text-slate-50">
                Recent transactions
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Latest entries in {formatMonthKey(selectedMonth)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onViewAllTransactions()}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-400 hover:text-blue-300 hover:underline whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded px-1 py-0.5"
            >
              <span>View all</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {recentTransactions.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center px-6 py-12 text-center space-y-3">
              <p className="text-sm font-medium text-slate-100">
                No transactions for {formatMonthKey(selectedMonth)}
              </p>
              <p className="text-xs text-slate-400 max-w-sm">
                Log your first expense to track rupee spending against your monthly budget.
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
          ) : (
            <div className="divide-y divide-slate-800/70 flex-1">
              {recentTransactions.map((expense) => (
                <div
                  key={expense.id}
                  className="flex items-center justify-between gap-4 px-6 py-3.5 hover:bg-[#171F2B] transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-slate-100 truncate">
                      {expense.title}
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-400">
                      <span className="font-mono tabular-nums">
                        {formatDisplayDate(expense.date)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{expense.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{expense.paymentMethod}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono text-sm font-medium tabular-nums text-slate-50 whitespace-nowrap">
                      {formatCurrency(expense.amount)}
                    </span>
                    <div className="inline-flex items-center gap-0.5">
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
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Row 2: Category Breakdown (Left) + Monthly Trend Chart (Right) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Category Breakdown */}
        <div className="lg:col-span-5 bg-[#121821] border border-slate-800/90 rounded-lg p-6 flex flex-col">
          <div className="mb-5">
            <h2 className="text-base font-semibold text-slate-50">
              Spending by category
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Select a category to filter ledger entries
            </p>
          </div>

          {categoryTotals.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center py-10 text-center">
              <p className="text-sm text-slate-400">
                No expenses recorded for {formatMonthKey(selectedMonth)}.
              </p>
            </div>
          ) : (
            <div className="space-y-3.5 flex-1">
              {categoryTotals.map((item) => (
                <button
                  key={item.category}
                  type="button"
                  onClick={() => onViewAllTransactions(item.category)}
                  className="group block w-full text-left rounded-md py-1.5 -mx-1.5 px-1.5 hover:bg-[#171F2B] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="font-medium text-slate-200 group-hover:text-blue-400 truncate">
                      {item.category}
                    </span>
                    <span className="font-mono text-xs tabular-nums text-slate-200 shrink-0">
                      {formatCurrency(item.amount)}{' '}
                      <span className="text-slate-500">
                        · {item.share.toFixed(0)}%
                      </span>
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full origin-left transition-transform duration-200"
                      style={{
                        backgroundColor: CATEGORY_COLORS[item.category],
                        transform: `scaleX(${Math.max(0.02, item.share / 100)})`,
                      }}
                    />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Monthly Spending Trend */}
        <div className="lg:col-span-7 bg-[#121821] border border-slate-800/90 rounded-lg p-6 flex flex-col justify-between">
          <div className="flex flex-wrap items-baseline justify-between gap-4 mb-6">
            <div>
              <h2 className="text-base font-semibold text-slate-50">
                Monthly spending trend
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Monthly outflow against your {formatCompactCurrency(monthlyLimit)} target line
              </p>
            </div>
            <div className="text-right min-h-[20px]">
              {activeHoveredItem ? (
                <span className="font-mono text-xs tabular-nums text-slate-100 font-medium">
                  {activeHoveredItem.fullLabel}: {formatCurrency(activeHoveredItem.total)}
                </span>
              ) : (
                <span className="text-xs text-slate-500">
                  Hover bars for exact totals
                </span>
              )}
            </div>
          </div>

          {monthlySeries.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
              <p className="text-sm text-slate-400">
                Add expenses to plot your monthly spending history.
              </p>
            </div>
          ) : (
            <div className="w-full overflow-x-auto">
              <svg
                viewBox="0 0 560 220"
                className="w-full h-56 overflow-visible"
                role="img"
                aria-label="Monthly spending bar chart"
              >
                {[0, 0.25, 0.5, 0.75, 1].map((tick) => {
                  const y = 180 - tick * 150;
                  const val = maxMonthlyTotal * tick;
                  return (
                    <g key={tick}>
                      <line
                        x1={64}
                        y1={y}
                        x2={548}
                        y2={y}
                        stroke="#1E293B"
                        strokeWidth={1}
                      />
                      <text
                        x={56}
                        y={y + 4}
                        textAnchor="end"
                        className="fill-slate-500 text-[10px] font-mono"
                      >
                        {formatCompactCurrency(val)}
                      </text>
                    </g>
                  );
                })}

                {monthlyLimit > 0 && monthlyLimit <= maxMonthlyTotal && (
                  <g>
                    <line
                      x1={64}
                      y1={180 - (monthlyLimit / maxMonthlyTotal) * 150}
                      x2={548}
                      y2={180 - (monthlyLimit / maxMonthlyTotal) * 150}
                      stroke="#F59E0B"
                      strokeWidth={1.25}
                      strokeDasharray="4 4"
                    />
                    <text
                      x={548}
                      y={180 - (monthlyLimit / maxMonthlyTotal) * 150 - 6}
                      textAnchor="end"
                      className="fill-amber-400 text-[10px] font-medium"
                    >
                      Budget {formatCompactCurrency(monthlyLimit)}
                    </text>
                  </g>
                )}

                {monthlySeries.map((item, idx) => {
                  const slotWidth = (548 - 76) / Math.max(monthlySeries.length, 1);
                  const barWidth = Math.min(54, slotWidth * 0.52);
                  const x = 76 + idx * slotWidth + (slotWidth - barWidth) / 2;
                  const barHeight = Math.max(
                    4,
                    (item.total / maxMonthlyTotal) * 150
                  );
                  const y = 180 - barHeight;
                  const isSelected =
                    selectedMonth === 'all' || selectedMonth === item.monthKey;
                  const isHovered = hoveredMonth === item.monthKey;
                  const isOverBudget = item.total > monthlyLimit;

                  const fill = isOverBudget
                    ? '#F43F5E'
                    : isSelected || isHovered
                      ? '#3B82F6'
                      : '#334155';

                  return (
                    <g
                      key={item.monthKey}
                      onMouseEnter={() => setHoveredMonth(item.monthKey)}
                      onMouseLeave={() => setHoveredMonth(null)}
                      className="cursor-pointer"
                    >
                      <rect
                        x={x}
                        y={y}
                        width={barWidth}
                        height={barHeight}
                        rx={3}
                        fill={fill}
                        className="transition-opacity duration-150"
                        opacity={hoveredMonth && !isHovered ? 0.55 : 1}
                      />
                      <text
                        x={x + barWidth / 2}
                        y={y - 6}
                        textAnchor="middle"
                        className="fill-slate-300 text-[10px] font-mono"
                      >
                        {formatCompactCurrency(item.total)}
                      </text>
                      <text
                        x={x + barWidth / 2}
                        y={202}
                        textAnchor="middle"
                        className={`text-[11px] ${
                          selectedMonth === item.monthKey
                            ? 'fill-slate-100 font-semibold'
                            : 'fill-slate-400'
                        }`}
                      >
                        {item.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
