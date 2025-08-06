import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { 
  insertEmployerSchema, 
  insertShiftSchema, 
  insertDownSchema,
  insertTournamentPayoutSchema,
  insertPayPeriodSchema
} from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  // Employers
  app.post("/api/employers", async (req, res) => {
    try {
      const data = insertEmployerSchema.parse(req.body);
      const employer = await storage.createEmployer(data);
      res.json(employer);
    } catch (error) {
      res.status(400).json({ message: error instanceof Error ? error.message : "Invalid data" });
    }
  });

  app.get("/api/employers", async (req, res) => {
    try {
      const employers = await storage.getEmployers();
      res.json(employers);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch employers" });
    }
  });

  app.get("/api/employers/:id", async (req, res) => {
    try {
      const employer = await storage.getEmployer(req.params.id);
      if (!employer) {
        return res.status(404).json({ message: "Employer not found" });
      }
      res.json(employer);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch employer" });
    }
  });

  app.patch("/api/employers/:id", async (req, res) => {
    try {
      const updates = insertEmployerSchema.partial().parse(req.body);
      const employer = await storage.updateEmployer(req.params.id, updates);
      res.json(employer);
    } catch (error) {
      res.status(400).json({ message: error instanceof Error ? error.message : "Invalid data" });
    }
  });

  // Shifts
  app.post("/api/shifts", async (req, res) => {
    try {
      const data = insertShiftSchema.parse(req.body);
      const shift = await storage.createShift(data);
      res.json(shift);
    } catch (error) {
      res.status(400).json({ message: error instanceof Error ? error.message : "Invalid data" });
    }
  });

  app.get("/api/shifts", async (req, res) => {
    try {
      const employerId = req.query.employerId as string | undefined;
      const shifts = await storage.getShifts(employerId);
      res.json(shifts);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch shifts" });
    }
  });

  app.get("/api/shifts/active", async (req, res) => {
    try {
      const employerId = req.query.employerId as string | undefined;
      const activeShift = await storage.getActiveShift(employerId);
      res.json(activeShift || null);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch active shift" });
    }
  });

  app.get("/api/shifts/:id", async (req, res) => {
    try {
      const shift = await storage.getShift(req.params.id);
      if (!shift) {
        return res.status(404).json({ message: "Shift not found" });
      }
      res.json(shift);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch shift" });
    }
  });

  app.patch("/api/shifts/:id", async (req, res) => {
    try {
      const updates = insertShiftSchema.partial().parse(req.body);
      const shift = await storage.updateShift(req.params.id, updates);
      res.json(shift);
    } catch (error) {
      res.status(400).json({ message: error instanceof Error ? error.message : "Invalid data" });
    }
  });

  app.post("/api/shifts/:id/finalize", async (req, res) => {
    try {
      const { totalCashOut } = z.object({ 
        totalCashOut: z.number().min(0) 
      }).parse(req.body);
      
      const shift = await storage.finalizeShift(req.params.id, totalCashOut);
      res.json(shift);
    } catch (error) {
      res.status(400).json({ message: error instanceof Error ? error.message : "Invalid data" });
    }
  });

  // Downs
  app.post("/api/downs", async (req, res) => {
    try {
      const data = insertDownSchema.parse(req.body);
      const down = await storage.createDown(data);
      res.json(down);
    } catch (error) {
      res.status(400).json({ message: error instanceof Error ? error.message : "Invalid data" });
    }
  });

  app.get("/api/shifts/:shiftId/downs", async (req, res) => {
    try {
      const downs = await storage.getDowns(req.params.shiftId);
      res.json(downs);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch downs" });
    }
  });

  app.patch("/api/downs/:id", async (req, res) => {
    try {
      const updates = insertDownSchema.partial().parse(req.body);
      const down = await storage.updateDown(req.params.id, updates);
      res.json(down);
    } catch (error) {
      res.status(400).json({ message: error instanceof Error ? error.message : "Invalid data" });
    }
  });

  app.delete("/api/downs/:id", async (req, res) => {
    try {
      const success = await storage.deleteDown(req.params.id);
      if (!success) {
        return res.status(404).json({ message: "Down not found" });
      }
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete down" });
    }
  });

  // Tournament Payouts
  app.post("/api/tournament-payouts", async (req, res) => {
    try {
      const data = insertTournamentPayoutSchema.parse(req.body);
      const payout = await storage.createTournamentPayout(data);
      res.json(payout);
    } catch (error) {
      res.status(400).json({ message: error instanceof Error ? error.message : "Invalid data" });
    }
  });

  app.get("/api/employers/:employerId/tournament-payouts", async (req, res) => {
    try {
      const payouts = await storage.getTournamentPayouts(req.params.employerId);
      res.json(payouts);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch tournament payouts" });
    }
  });

  // Pay Periods
  app.post("/api/pay-periods", async (req, res) => {
    try {
      const data = insertPayPeriodSchema.parse(req.body);
      const period = await storage.createPayPeriod(data);
      res.json(period);
    } catch (error) {
      res.status(400).json({ message: error instanceof Error ? error.message : "Invalid data" });
    }
  });

  app.get("/api/employers/:employerId/pay-periods", async (req, res) => {
    try {
      const periods = await storage.getPayPeriods(req.params.employerId);
      res.json(periods);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch pay periods" });
    }
  });

  app.get("/api/employers/:employerId/pay-periods/current", async (req, res) => {
    try {
      const period = await storage.getCurrentPayPeriod(req.params.employerId);
      res.json(period || null);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch current pay period" });
    }
  });

  // Statistics
  app.get("/api/employers/:employerId/weekly-stats", async (req, res) => {
    try {
      const weekStart = req.query.weekStart ? new Date(req.query.weekStart as string) : new Date();
      const stats = await storage.getWeeklyStats(req.params.employerId, weekStart);
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch weekly stats" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
