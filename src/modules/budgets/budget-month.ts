import { AppError } from '../../utils/app-error.js';
import { addMonths, currentMonthIST } from '../../utils/dates.js';

/** A budget can be set for this month and, to plan ahead, the next one. */
export const BUDGET_MONTHS_AHEAD = 1;

/** Past months are history, and months further out than next month can't be planned yet. */
export function assertBudgetMonthEditable(month: string, current = currentMonthIST()) {
  if (month < current) {
    throw new AppError(409, 'PAST_MONTH', "Budgets for past months can't be changed");
  }
  if (month > addMonths(current, BUDGET_MONTHS_AHEAD)) {
    throw AppError.badRequest('Budgets can only be set for this month and next month', { month: 'Too far ahead' });
  }
}
