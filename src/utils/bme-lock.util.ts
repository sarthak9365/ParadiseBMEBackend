/**
 * BME Date Lock Logic Utility
 * Determines if a Biomedical Engineer can edit PMS/Calibration dates
 */

export interface BMELockResult {
  canEdit: boolean;
  startDate: Date;
  endDate: Date;
  daysUntilWindow?: number;
  daysRemaining?: number;
  message: string;
}

/**
 * Check if BME can edit dates based on next due date
 * @param nextDueDate - The next PMS or Calibration due date
 * @returns Lock result with window information
 */
export function canBMEEditDates(nextDueDate: Date): BMELockResult {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const dueDate = new Date(nextDueDate);
  dueDate.setHours(0, 0, 0, 0);

  // Calculate standard window: nextDueDate ± 7 days
  let startDate = new Date(dueDate);
  startDate.setDate(startDate.getDate() - 7);

  let endDate = new Date(dueDate);
  endDate.setDate(endDate.getDate() + 7);

  // Early Month Rule: If due date is 1st-7th of month, start from 1st
  if (dueDate.getDate() <= 7) {
    startDate = new Date(dueDate.getFullYear(), dueDate.getMonth(), 1);
    // End date should be 14 days from start (1st to 14th)
    endDate = new Date(dueDate.getFullYear(), dueDate.getMonth(), 14);
  }

  // Check if today is within the window
  const canEdit = today >= startDate && today <= endDate;

  // Calculate days until window opens (if not yet open)
  let daysUntilWindow: number | undefined;
  if (today < startDate) {
    const diffTime = startDate.getTime() - today.getTime();
    daysUntilWindow = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }

  // Calculate days remaining in window (if currently open)
  let daysRemaining: number | undefined;
  if (canEdit) {
    const diffTime = endDate.getTime() - today.getTime();
    daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }

  let message = '';
  if (canEdit) {
    message = `Editing available. ${daysRemaining} day(s) remaining in edit window.`;
  } else if (today < startDate) {
    message = `Editing will be available from ${formatDate(startDate)} to ${formatDate(endDate)}. ${daysUntilWindow} day(s) until window opens.`;
  } else {
    message = `Edit window has expired. Editing was available from ${formatDate(startDate)} to ${formatDate(endDate)}. Contact Assistant Manager for changes.`;
  }

  return {
    canEdit,
    startDate,
    endDate,
    daysUntilWindow,
    daysRemaining,
    message
  };
}

/**
 * Format date to DD/MM/YYYY
 */
function formatDate(date: Date): string {
  const day = date.getDate().toString().padStart(2, '0');
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

/**
 * Get allowed date range for date picker
 */
export function getAllowedDateRange(nextDueDate: Date): { min: Date; max: Date } {
  const result = canBMEEditDates(nextDueDate);
  return {
    min: result.startDate,
    max: result.endDate
  };
}

