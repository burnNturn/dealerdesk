import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DollarSign, Clock, TrendingUp, Trophy } from "lucide-react";
import { formatCurrency, getWeekStart } from "@/lib/time-utils";
import type { EmployerWithStats, ShiftWithDowns } from "@shared/schema";

interface FinancialOverviewProps {
  employerId: string;
}

export default function FinancialOverview({ employerId }: FinancialOverviewProps) {
  const { data: employer } = useQuery<EmployerWithStats>({
    queryKey: ["/api/employers", employerId],
  });

  const { data: shifts = [] } = useQuery<ShiftWithDowns[]>({
    queryKey: ["/api/shifts", employerId],
  });

  const { data: weeklyStats } = useQuery({
    queryKey: ["/api/employers", employerId, "weekly-stats"],
  });

  // Calculate current pay period stats (simplified - assumes bi-weekly)
  const currentDate = new Date();
  const payPeriodStart = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
  const payPeriodEnd = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
  
  const payPeriodShifts = shifts.filter(shift => {
    const shiftDate = new Date(shift.clockIn);
    return shiftDate >= payPeriodStart && shiftDate <= payPeriodEnd;
  });

  const calculatePayPeriodStats = () => {
    const totalMinutes = payPeriodShifts.reduce((total, shift) => {
      if (!shift.clockOut) return total;
      const duration = new Date(shift.clockOut).getTime() - new Date(shift.clockIn).getTime();
      return total + duration / (1000 * 60);
    }, 0);
    
    const totalHours = totalMinutes / 60;
    const basePay = totalHours * (employer ? Number(employer.baseHourlyRate) : 0);
    
    const allDowns = payPeriodShifts.flatMap(shift => shift.downs);
    const cashTips = allDowns
      .filter(down => down.tipAmount)
      .reduce((total, down) => total + Number(down.tipAmount), 0);
    
    const tournamentDowns = allDowns.filter(down => down.downType === 'tournament').length;
    const tournamentPool = tournamentDowns * 12.5; // Estimated $12.50 per tournament down
    
    return {
      totalHours,
      basePay,
      cashTips,
      tournamentPool,
      estimatedTotal: basePay + cashTips + tournamentPool,
    };
  };

  const stats = calculatePayPeriodStats();

  return (
    <Card data-testid="card-financial-overview">
      <CardHeader>
        <CardTitle>Financial Overview</CardTitle>
        <p className="text-sm text-muted-foreground">
          Current pay period: {payPeriodStart.toLocaleDateString()} - {payPeriodEnd.toLocaleDateString()}
        </p>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="text-center" data-testid="stat-base-pay">
            <div className="w-12 h-12 bg-muted rounded-lg flex items-center justify-center mx-auto mb-2">
              <Clock className="h-6 w-6 text-muted-foreground" />
            </div>
            <p className="text-sm text-muted-foreground font-medium mb-2">Base Pay</p>
            <p className="text-2xl font-bold text-foreground">
              {formatCurrency(stats.basePay)}
            </p>
            <p className="text-xs text-muted-foreground">
              {stats.totalHours.toFixed(1)}h × {employer ? formatCurrency(employer.baseHourlyRate) : '$0'}/hr
            </p>
          </div>
          
          <div className="text-center" data-testid="stat-cash-tips">
            <div className="w-12 h-12 bg-secondary/10 rounded-lg flex items-center justify-center mx-auto mb-2">
              <DollarSign className="h-6 w-6 text-secondary" />
            </div>
            <p className="text-sm text-muted-foreground font-medium mb-2">Cash Tips</p>
            <p className="text-2xl font-bold text-secondary">
              {formatCurrency(stats.cashTips)}
            </p>
            <p className="text-xs text-muted-foreground">
              {stats.cashTips > 0 
                ? `Average: ${formatCurrency(stats.cashTips / Math.max(1, payPeriodShifts.flatMap(s => s.downs.filter(d => d.downType === 'cash_game')).length))}/down`
                : 'No tips recorded'
              }
            </p>
          </div>
          
          <div className="text-center" data-testid="stat-tournament-pool">
            <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-2">
              <Trophy className="h-6 w-6 text-primary" />
            </div>
            <p className="text-sm text-muted-foreground font-medium mb-2">Tournament Pool</p>
            <p className="text-2xl font-bold text-primary">
              {formatCurrency(stats.tournamentPool)}
            </p>
            <p className="text-xs text-muted-foreground">
              {payPeriodShifts.flatMap(s => s.downs.filter(d => d.downType === 'tournament')).length} downs completed
            </p>
          </div>
          
          <div className="text-center" data-testid="stat-estimated-total">
            <div className="w-12 h-12 bg-accent/10 rounded-lg flex items-center justify-center mx-auto mb-2">
              <TrendingUp className="h-6 w-6 text-accent" />
            </div>
            <p className="text-sm text-muted-foreground font-medium mb-2">Estimated Total</p>
            <p className="text-2xl font-bold text-accent">
              {formatCurrency(stats.estimatedTotal)}
            </p>
            <p className="text-xs text-muted-foreground">Before taxes</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
