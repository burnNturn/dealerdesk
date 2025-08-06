import { format, parseISO, differenceInMinutes, startOfWeek, addMinutes } from "date-fns";

export function formatTime(date: Date | string): string {
  const d = typeof date === 'string' ? parseISO(date) : date;
  return format(d, 'h:mm a');
}

export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

export function calculateDuration(start: Date | string, end: Date | string): number {
  const startDate = typeof start === 'string' ? parseISO(start) : start;
  const endDate = typeof end === 'string' ? parseISO(end) : end;
  return differenceInMinutes(endDate, startDate);
}

export function generateTimeBlocks(startTime: Date, endTime?: Date): Array<{ start: Date; end: Date }> {
  const blocks: Array<{ start: Date; end: Date }> = [];
  
  // Round start time to nearest 30-minute block
  const roundedStart = new Date(startTime);
  const minutes = roundedStart.getMinutes();
  const roundedMinutes = minutes < 30 ? 0 : 30;
  roundedStart.setMinutes(roundedMinutes, 0, 0);
  
  let currentStart = new Date(roundedStart);
  const finalEndTime = endTime || new Date();
  
  while (currentStart < finalEndTime) {
    const blockEnd = addMinutes(currentStart, 30);
    blocks.push({
      start: new Date(currentStart),
      end: new Date(blockEnd)
    });
    currentStart = blockEnd;
  }
  
  return blocks;
}

export function getWeekStart(date: Date = new Date()): Date {
  return startOfWeek(date, { weekStartsOn: 0 }); // Sunday
}

export function formatCurrency(amount: number | string): string {
  const num = typeof amount === 'string' ? parseFloat(amount) : amount;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD'
  }).format(num);
}

export function getCurrentTimeBlock(): { start: Date; end: Date } {
  const now = new Date();
  const minutes = now.getMinutes();
  const roundedMinutes = minutes < 30 ? 0 : 30;
  
  const start = new Date(now);
  start.setMinutes(roundedMinutes, 0, 0);
  
  const end = addMinutes(start, 30);
  
  return { start, end };
}
