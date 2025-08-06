import { 
  type Employer, 
  type InsertEmployer,
  type Shift,
  type InsertShift,
  type Down,
  type InsertDown,
  type TournamentPayout,
  type InsertTournamentPayout,
  type PayPeriod,
  type InsertPayPeriod,
  type ShiftWithDowns,
  type EmployerWithStats
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Employers
  createEmployer(employer: InsertEmployer): Promise<Employer>;
  getEmployers(): Promise<EmployerWithStats[]>;
  getEmployer(id: string): Promise<Employer | undefined>;
  updateEmployer(id: string, updates: Partial<InsertEmployer>): Promise<Employer>;
  
  // Shifts
  createShift(shift: InsertShift): Promise<Shift>;
  getShifts(employerId?: string): Promise<ShiftWithDowns[]>;
  getShift(id: string): Promise<ShiftWithDowns | undefined>;
  getActiveShift(employerId?: string): Promise<ShiftWithDowns | undefined>;
  updateShift(id: string, updates: Partial<InsertShift>): Promise<Shift>;
  finalizeShift(id: string, totalCashOut: number): Promise<Shift>;
  
  // Downs
  createDown(down: InsertDown): Promise<Down>;
  getDowns(shiftId: string): Promise<Down[]>;
  updateDown(id: string, updates: Partial<InsertDown>): Promise<Down>;
  deleteDown(id: string): Promise<boolean>;
  
  // Tournament Payouts
  createTournamentPayout(payout: InsertTournamentPayout): Promise<TournamentPayout>;
  getTournamentPayouts(employerId: string): Promise<TournamentPayout[]>;
  
  // Pay Periods
  createPayPeriod(period: InsertPayPeriod): Promise<PayPeriod>;
  getPayPeriods(employerId: string): Promise<PayPeriod[]>;
  getCurrentPayPeriod(employerId: string): Promise<PayPeriod | undefined>;
  
  // Statistics
  getWeeklyStats(employerId: string, weekStart: Date): Promise<{
    totalHours: number;
    totalTips: number;
    totalShifts: number;
    averageDown: number;
  }>;
}

export class MemStorage implements IStorage {
  private employers: Map<string, Employer> = new Map();
  private shifts: Map<string, Shift> = new Map();
  private downs: Map<string, Down> = new Map();
  private tournamentPayouts: Map<string, TournamentPayout> = new Map();
  private payPeriods: Map<string, PayPeriod> = new Map();

  // Employers
  async createEmployer(insertEmployer: InsertEmployer): Promise<Employer> {
    const id = randomUUID();
    const employer: Employer = {
      id,
      ...insertEmployer,
      isActive: insertEmployer.isActive ?? true,
      createdAt: new Date(),
    };
    this.employers.set(id, employer);
    return employer;
  }

  async getEmployers(): Promise<EmployerWithStats[]> {
    const employers = Array.from(this.employers.values());
    return employers.map(employer => ({
      ...employer,
      totalHours: this.calculateTotalHours(employer.id),
      totalEarnings: this.calculateTotalEarnings(employer.id),
      activeShifts: this.getActiveShiftCount(employer.id),
    }));
  }

  async getEmployer(id: string): Promise<Employer | undefined> {
    return this.employers.get(id);
  }

  async updateEmployer(id: string, updates: Partial<InsertEmployer>): Promise<Employer> {
    const employer = this.employers.get(id);
    if (!employer) throw new Error("Employer not found");
    
    const updated = { ...employer, ...updates };
    this.employers.set(id, updated);
    return updated;
  }

  // Shifts
  async createShift(insertShift: InsertShift): Promise<Shift> {
    const id = randomUUID();
    const shift: Shift = {
      id,
      ...insertShift,
      clockIn: new Date(insertShift.clockIn),
      clockOut: insertShift.clockOut ? new Date(insertShift.clockOut) : null,
      isFinalized: false,
      totalCashOut: null,
      averageCashGameDown: null,
      notes: insertShift.notes || null,
      createdAt: new Date(),
    };
    this.shifts.set(id, shift);
    return shift;
  }

  async getShifts(employerId?: string): Promise<ShiftWithDowns[]> {
    const shifts = Array.from(this.shifts.values())
      .filter(shift => !employerId || shift.employerId === employerId)
      .sort((a, b) => b.clockIn.getTime() - a.clockIn.getTime());

    return Promise.all(shifts.map(async shift => ({
      ...shift,
      downs: await this.getDowns(shift.id),
      employer: this.employers.get(shift.employerId)!,
    })));
  }

  async getShift(id: string): Promise<ShiftWithDowns | undefined> {
    const shift = this.shifts.get(id);
    if (!shift) return undefined;

    return {
      ...shift,
      downs: await this.getDowns(shift.id),
      employer: this.employers.get(shift.employerId)!,
    };
  }

  async getActiveShift(employerId?: string): Promise<ShiftWithDowns | undefined> {
    const activeShift = Array.from(this.shifts.values())
      .find(shift => 
        !shift.isFinalized && 
        (!employerId || shift.employerId === employerId)
      );

    if (!activeShift) return undefined;

    return {
      ...activeShift,
      downs: await this.getDowns(activeShift.id),
      employer: this.employers.get(activeShift.employerId)!,
    };
  }

  async updateShift(id: string, updates: Partial<InsertShift>): Promise<Shift> {
    const shift = this.shifts.get(id);
    if (!shift) throw new Error("Shift not found");

    const updated: Shift = {
      ...shift,
      ...updates,
      clockOut: updates.clockOut ? new Date(updates.clockOut) : shift.clockOut,
      clockIn: updates.clockIn ? new Date(updates.clockIn) : shift.clockIn,
    };
    this.shifts.set(id, updated);
    return updated;
  }

  async finalizeShift(id: string, totalCashOut: number): Promise<Shift> {
    const shift = this.shifts.get(id);
    if (!shift) throw new Error("Shift not found");

    const downs = await this.getDowns(id);
    const cashGameDowns = downs.filter(down => down.downType === 'cash_game' && down.tipAmount);
    const averageCashGameDown = cashGameDowns.length > 0 
      ? cashGameDowns.reduce((sum, down) => sum + Number(down.tipAmount), 0) / cashGameDowns.length
      : 0;

    const updated = {
      ...shift,
      isFinalized: true,
      clockOut: new Date(),
      totalCashOut: totalCashOut.toString(),
      averageCashGameDown: averageCashGameDown.toString(),
    };
    this.shifts.set(id, updated);
    return updated;
  }

  // Downs
  async createDown(insertDown: InsertDown): Promise<Down> {
    const id = randomUUID();
    const down: Down = {
      id,
      ...insertDown,
      startTime: new Date(insertDown.startTime),
      endTime: new Date(insertDown.endTime),
      tableNumber: insertDown.tableNumber || null,
      tipAmount: insertDown.tipAmount || null,
      notes: insertDown.notes || null,
      isCompleted: insertDown.isCompleted || false,
      createdAt: new Date(),
    };
    this.downs.set(id, down);
    return down;
  }

  async getDowns(shiftId: string): Promise<Down[]> {
    return Array.from(this.downs.values())
      .filter(down => down.shiftId === shiftId)
      .sort((a, b) => a.startTime.getTime() - b.startTime.getTime());
  }

  async updateDown(id: string, updates: Partial<InsertDown>): Promise<Down> {
    const down = this.downs.get(id);
    if (!down) throw new Error("Down not found");

    const updated = {
      ...down,
      ...updates,
      startTime: updates.startTime ? new Date(updates.startTime) : down.startTime,
      endTime: updates.endTime ? new Date(updates.endTime) : down.endTime,
    };
    this.downs.set(id, updated);
    return updated;
  }

  async deleteDown(id: string): Promise<boolean> {
    return this.downs.delete(id);
  }

  // Tournament Payouts
  async createTournamentPayout(insertPayout: InsertTournamentPayout): Promise<TournamentPayout> {
    const id = randomUUID();
    const payout: TournamentPayout = {
      id,
      ...insertPayout,
      dateProcessed: new Date(),
    };
    this.tournamentPayouts.set(id, payout);
    return payout;
  }

  async getTournamentPayouts(employerId: string): Promise<TournamentPayout[]> {
    return Array.from(this.tournamentPayouts.values())
      .filter(payout => payout.employerId === employerId)
      .sort((a, b) => b.dateProcessed.getTime() - a.dateProcessed.getTime());
  }

  // Pay Periods
  async createPayPeriod(insertPeriod: InsertPayPeriod): Promise<PayPeriod> {
    const id = randomUUID();
    const period: PayPeriod = {
      id,
      ...insertPeriod,
      startDate: new Date(insertPeriod.startDate),
      endDate: new Date(insertPeriod.endDate),
      isComplete: insertPeriod.isComplete ?? false,
      totalHours: insertPeriod.totalHours || null,
      totalBasePay: insertPeriod.totalBasePay || null,
      totalCashTips: insertPeriod.totalCashTips || null,
      totalTournamentPayouts: insertPeriod.totalTournamentPayouts || null,
      estimatedTotal: insertPeriod.estimatedTotal || null,
    };
    this.payPeriods.set(id, period);
    return period;
  }

  async getPayPeriods(employerId: string): Promise<PayPeriod[]> {
    return Array.from(this.payPeriods.values())
      .filter(period => period.employerId === employerId)
      .sort((a, b) => b.startDate.getTime() - a.startDate.getTime());
  }

  async getCurrentPayPeriod(employerId: string): Promise<PayPeriod | undefined> {
    const now = new Date();
    return Array.from(this.payPeriods.values())
      .find(period => 
        period.employerId === employerId &&
        period.startDate <= now &&
        period.endDate >= now
      );
  }

  // Statistics helpers
  private calculateTotalHours(employerId: string): number {
    const shifts = Array.from(this.shifts.values())
      .filter(shift => shift.employerId === employerId && shift.clockOut);
    
    return shifts.reduce((total, shift) => {
      if (shift.clockOut) {
        const hours = (shift.clockOut.getTime() - shift.clockIn.getTime()) / (1000 * 60 * 60);
        return total + hours;
      }
      return total;
    }, 0);
  }

  private calculateTotalEarnings(employerId: string): number {
    const employer = this.employers.get(employerId);
    if (!employer) return 0;

    const totalHours = this.calculateTotalHours(employerId);
    const basePay = totalHours * Number(employer.baseHourlyRate);

    const shifts = Array.from(this.shifts.values())
      .filter(shift => shift.employerId === employerId);
    
    const totalTips = shifts.reduce((total, shift) => {
      const downs = Array.from(this.downs.values())
        .filter(down => down.shiftId === shift.id && down.tipAmount);
      
      return total + downs.reduce((sum, down) => sum + Number(down.tipAmount), 0);
    }, 0);

    return basePay + totalTips;
  }

  private getActiveShiftCount(employerId: string): number {
    return Array.from(this.shifts.values())
      .filter(shift => shift.employerId === employerId && !shift.isFinalized).length;
  }

  async getWeeklyStats(employerId: string, weekStart: Date): Promise<{
    totalHours: number;
    totalTips: number;
    totalShifts: number;
    averageDown: number;
  }> {
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 7);

    const weekShifts = Array.from(this.shifts.values())
      .filter(shift => 
        shift.employerId === employerId &&
        shift.clockIn >= weekStart &&
        shift.clockIn < weekEnd
      );

    const totalHours = weekShifts.reduce((total, shift) => {
      if (shift.clockOut) {
        const hours = (shift.clockOut.getTime() - shift.clockIn.getTime()) / (1000 * 60 * 60);
        return total + hours;
      }
      return total;
    }, 0);

    const allDowns = weekShifts.flatMap(shift => 
      Array.from(this.downs.values()).filter(down => down.shiftId === shift.id)
    );

    const totalTips = allDowns
      .filter(down => down.tipAmount)
      .reduce((sum, down) => sum + Number(down.tipAmount), 0);

    const cashGameDowns = allDowns.filter(down => 
      down.downType === 'cash_game' && down.tipAmount
    );

    const averageDown = cashGameDowns.length > 0 
      ? totalTips / cashGameDowns.length 
      : 0;

    return {
      totalHours,
      totalTips,
      totalShifts: weekShifts.length,
      averageDown,
    };
  }
}

export const storage = new MemStorage();
