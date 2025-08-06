import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, decimal, timestamp, boolean, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const employers = pgTable("employers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  baseHourlyRate: decimal("base_hourly_rate", { precision: 10, scale: 2 }).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").default(sql`now()`).notNull(),
});

export const shifts = pgTable("shifts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  employerId: varchar("employer_id").references(() => employers.id).notNull(),
  clockIn: timestamp("clock_in").notNull(),
  clockOut: timestamp("clock_out"),
  isFinalized: boolean("is_finalized").default(false).notNull(),
  totalCashOut: decimal("total_cash_out", { precision: 10, scale: 2 }),
  averageCashGameDown: decimal("average_cash_game_down", { precision: 10, scale: 2 }),
  notes: text("notes"),
  createdAt: timestamp("created_at").default(sql`now()`).notNull(),
});

export const downs = pgTable("downs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  shiftId: varchar("shift_id").references(() => shifts.id).notNull(),
  startTime: timestamp("start_time").notNull(),
  endTime: timestamp("end_time").notNull(),
  downType: text("down_type", { 
    enum: ["cash_game", "tournament", "break", "dead_spread", "brush_break"] 
  }).notNull(),
  tableNumber: text("table_number"),
  tipAmount: decimal("tip_amount", { precision: 10, scale: 2 }),
  isCompleted: boolean("is_completed").default(false).notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at").default(sql`now()`).notNull(),
});

export const tournamentPayouts = pgTable("tournament_payouts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  employerId: varchar("employer_id").references(() => employers.id).notNull(),
  payoutType: text("payout_type", { enum: ["individual", "weekly", "pay_period"] }).notNull(),
  identifier: text("identifier").notNull(), // tournament name, week date, or pay period
  totalAmount: decimal("total_amount", { precision: 10, scale: 2 }).notNull(),
  totalDowns: integer("total_downs").notNull(),
  payoutPerDown: decimal("payout_per_down", { precision: 10, scale: 2 }).notNull(),
  dateProcessed: timestamp("date_processed").default(sql`now()`).notNull(),
});

export const payPeriods = pgTable("pay_periods", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  employerId: varchar("employer_id").references(() => employers.id).notNull(),
  startDate: timestamp("start_date").notNull(),
  endDate: timestamp("end_date").notNull(),
  isComplete: boolean("is_complete").default(false).notNull(),
  totalHours: decimal("total_hours", { precision: 10, scale: 2 }),
  totalBasePay: decimal("total_base_pay", { precision: 10, scale: 2 }),
  totalCashTips: decimal("total_cash_tips", { precision: 10, scale: 2 }),
  totalTournamentPayouts: decimal("total_tournament_payouts", { precision: 10, scale: 2 }),
  estimatedTotal: decimal("estimated_total", { precision: 10, scale: 2 }),
});

// Insert schemas
export const insertEmployerSchema = createInsertSchema(employers).omit({
  id: true,
  createdAt: true,
});

export const insertShiftSchema = createInsertSchema(shifts).omit({
  id: true,
  createdAt: true,
}).extend({
  clockIn: z.string().datetime(),
  clockOut: z.string().datetime().optional(),
});

export const insertDownSchema = createInsertSchema(downs).omit({
  id: true,
  createdAt: true,
}).extend({
  startTime: z.string().datetime(),
  endTime: z.string().datetime(),
});

export const insertTournamentPayoutSchema = createInsertSchema(tournamentPayouts).omit({
  id: true,
  dateProcessed: true,
});

export const insertPayPeriodSchema = createInsertSchema(payPeriods).omit({
  id: true,
});

// Types
export type Employer = typeof employers.$inferSelect;
export type InsertEmployer = z.infer<typeof insertEmployerSchema>;

export type Shift = typeof shifts.$inferSelect;
export type InsertShift = z.infer<typeof insertShiftSchema>;

export type Down = typeof downs.$inferSelect;
export type InsertDown = z.infer<typeof insertDownSchema>;

export type TournamentPayout = typeof tournamentPayouts.$inferSelect;
export type InsertTournamentPayout = z.infer<typeof insertTournamentPayoutSchema>;

export type PayPeriod = typeof payPeriods.$inferSelect;
export type InsertPayPeriod = z.infer<typeof insertPayPeriodSchema>;

// Extended types with relations
export type ShiftWithDowns = Shift & {
  downs: Down[];
  employer: Employer;
};

export type EmployerWithStats = Employer & {
  totalHours?: number;
  totalEarnings?: number;
  activeShifts?: number;
};
