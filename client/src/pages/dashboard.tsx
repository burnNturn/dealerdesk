import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "wouter";
import { Clock, DollarSign, Play, TrendingUp, Bell, User, Plus, Calendar, Trophy } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import ShiftTracker from "../components/shift-tracker";
import FinancialOverview from "../components/financial-overview";
import { formatTime, formatDuration, formatCurrency, getWeekStart } from "@/lib/time-utils";
import type { EmployerWithStats, ShiftWithDowns } from "@shared/schema";

export default function Dashboard() {
  const [selectedEmployerId, setSelectedEmployerId] = useState<string>("");

  const { data: employers = [], isLoading: employersLoading } = useQuery<EmployerWithStats[]>({
    queryKey: ["/api/employers"],
  });

  const { data: activeShift } = useQuery<ShiftWithDowns | null>({
    queryKey: ["/api/shifts/active", selectedEmployerId],
    enabled: !!selectedEmployerId,
  });

  const { data: recentShifts = [] } = useQuery<ShiftWithDowns[]>({
    queryKey: ["/api/shifts", selectedEmployerId],
    enabled: !!selectedEmployerId,
  });

  const { data: weeklyStats } = useQuery<{
    totalHours: number;
    totalTips: number;
    totalShifts: number;
    averageDown: number;
  }>({
    queryKey: ["/api/employers", selectedEmployerId, "weekly-stats"],
    enabled: !!selectedEmployerId,
  });

  // Auto-select first employer if none selected
  if (employers.length > 0 && !selectedEmployerId) {
    setSelectedEmployerId(employers[0].id);
  }

  const currentEmployer = employers.find(emp => emp.id === selectedEmployerId);
  const recentShiftsDisplay = recentShifts.slice(0, 3);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card shadow-sm border-b border-border sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                <span className="text-primary-foreground font-bold">♠</span>
              </div>
              <h1 className="text-xl font-semibold text-foreground">DealerTrack Pro</h1>
            </div>
            <div className="flex items-center space-x-4">
              <Button variant="ghost" size="icon" data-testid="button-notifications">
                <Bell className="h-5 w-5" />
              </Button>
              <div className="w-8 h-8 bg-muted rounded-full flex items-center justify-center">
                <User className="h-4 w-4 text-muted-foreground" />
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="stat-card" data-testid="card-weekly-hours">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground font-medium">This Week</p>
                  <p className="text-2xl font-bold text-foreground">
                    {weeklyStats ? `${weeklyStats.totalHours.toFixed(1)}h` : '0h'}
                  </p>
                  <p className="text-xs text-secondary font-medium">
                    {weeklyStats && weeklyStats.totalShifts > 0 ? `${weeklyStats.totalShifts} shifts` : 'No shifts'}
                  </p>
                </div>
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                  <Clock className="text-primary text-lg" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="stat-card" data-testid="card-weekly-tips">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground font-medium">Weekly Tips</p>
                  <p className="text-2xl font-bold text-foreground">
                    {weeklyStats ? formatCurrency(weeklyStats.totalTips) : '$0'}
                  </p>
                  <p className="text-xs text-secondary font-medium">
                    {weeklyStats && weeklyStats.totalTips > 0 ? 'Cash games' : 'No tips yet'}
                  </p>
                </div>
                <div className="w-12 h-12 bg-secondary/10 rounded-lg flex items-center justify-center">
                  <DollarSign className="text-secondary text-lg" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="stat-card" data-testid="card-active-shift">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground font-medium">Active Shift</p>
                  <p className="text-2xl font-bold text-foreground">
                    {activeShift ? formatDuration(
                      Math.round((new Date().getTime() - activeShift.clockIn.getTime()) / (1000 * 60))
                    ) : 'None'}
                  </p>
                  <p className="text-xs text-accent font-medium">
                    {activeShift ? currentEmployer?.name : 'Clock in to start'}
                  </p>
                </div>
                <div className="w-12 h-12 bg-accent/10 rounded-lg flex items-center justify-center">
                  <Play className="text-accent text-lg" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="stat-card" data-testid="card-avg-down">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground font-medium">Avg Down</p>
                  <p className="text-2xl font-bold text-foreground">
                    {weeklyStats ? formatCurrency(weeklyStats.averageDown) : '$0'}
                  </p>
                  <p className="text-xs text-muted-foreground font-medium">Cash games only</p>
                </div>
                <div className="w-12 h-12 bg-muted rounded-lg flex items-center justify-center">
                  <TrendingUp className="text-muted-foreground text-lg" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Active Shift Panel */}
          <div className="lg:col-span-2">
            {activeShift && selectedEmployerId ? (
              <ShiftTracker 
                shift={activeShift} 
                employerId={selectedEmployerId}
              />
            ) : (
              <Card>
                <CardContent className="p-8 text-center">
                  <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                    <Clock className="h-8 w-8 text-muted-foreground" />
                  </div>
                  <h3 className="text-lg font-semibold mb-2">No Active Shift</h3>
                  <p className="text-muted-foreground mb-4">
                    Clock in to start tracking your shift and downs
                  </p>
                  <Link href="/shifts">
                    <Button data-testid="button-start-shift">
                      <Play className="w-4 h-4 mr-2" />
                      Start New Shift
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Employers Panel */}
            <Card data-testid="card-employers">
              <div className="p-4 border-b border-border">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-foreground">Employers</h3>
                  <Link href="/employers">
                    <Button variant="ghost" size="icon" data-testid="button-add-employer">
                      <Plus className="h-4 w-4" />
                    </Button>
                  </Link>
                </div>
              </div>
              <div className="p-4 space-y-3">
                {employersLoading ? (
                  <div className="text-center py-4">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto"></div>
                  </div>
                ) : employers.length === 0 ? (
                  <div className="text-center py-4">
                    <p className="text-sm text-muted-foreground mb-2">No employers added</p>
                    <Link href="/employers">
                      <Button variant="outline" size="sm">Add Employer</Button>
                    </Link>
                  </div>
                ) : (
                  employers.map(employer => (
                    <div 
                      key={employer.id}
                      className={`flex items-center justify-between p-3 rounded-lg cursor-pointer transition-colors ${
                        selectedEmployerId === employer.id 
                          ? 'bg-primary/10 border border-primary/20' 
                          : 'bg-muted/50 hover:bg-muted/70'
                      }`}
                      onClick={() => setSelectedEmployerId(employer.id)}
                      data-testid={`employer-${employer.id}`}
                    >
                      <div>
                        <p className="font-medium text-foreground">{employer.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {formatCurrency(employer.baseHourlyRate)}/hr • {employer.isActive ? 'Active' : 'Inactive'}
                        </p>
                      </div>
                      <div className={`w-3 h-3 rounded-full ${
                        employer.activeShifts && employer.activeShifts > 0 
                          ? 'bg-secondary active-indicator' 
                          : 'bg-muted-foreground'
                      }`} />
                    </div>
                  ))
                )}
              </div>
            </Card>

            {/* Quick Actions */}
            <Card data-testid="card-quick-actions">
              <div className="p-4 border-b border-border">
                <h3 className="font-semibold text-foreground">Quick Actions</h3>
              </div>
              <div className="p-4 space-y-3">
                <Link href="/shifts">
                  <Button className="w-full" data-testid="button-start-new-shift">
                    <Play className="w-4 h-4 mr-2" />
                    Start New Shift
                  </Button>
                </Link>
                
                <Link href="/shifts">
                  <Button variant="outline" className="w-full" data-testid="button-view-pay-period">
                    <Calendar className="w-4 h-4 mr-2" />
                    View Pay Period
                  </Button>
                </Link>
                
                <Button variant="outline" className="w-full" data-testid="button-tournament-payout">
                  <Trophy className="w-4 h-4 mr-2" />
                  Tournament Payout
                </Button>
              </div>
            </Card>

            {/* Recent Shifts */}
            <Card data-testid="card-recent-shifts">
              <div className="p-4 border-b border-border">
                <h3 className="font-semibold text-foreground">Recent Shifts</h3>
              </div>
              <div className="p-4 space-y-3">
                {recentShiftsDisplay.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    No recent shifts
                  </p>
                ) : (
                  recentShiftsDisplay.map(shift => (
                    <div key={shift.id} className="p-3 bg-muted/50 rounded-lg" data-testid={`shift-${shift.id}`}>
                      <div className="flex items-center justify-between mb-2">
                        <p className="font-medium text-foreground">
                          {new Date(shift.clockIn).toLocaleDateString()}
                        </p>
                        <p className="text-sm font-semibold text-secondary">
                          {shift.totalCashOut ? formatCurrency(shift.totalCashOut) : 'In Progress'}
                        </p>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {shift.clockOut 
                          ? formatDuration(Math.round((new Date(shift.clockOut).getTime() - new Date(shift.clockIn).getTime()) / (1000 * 60)))
                          : 'Active'} • {shift.employer.name}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </Card>
          </div>
        </div>

        {/* Financial Overview */}
        {selectedEmployerId && (
          <div className="mt-8">
            <FinancialOverview employerId={selectedEmployerId} />
          </div>
        )}
      </div>

      {/* Floating Action Button */}
      <div className="fixed bottom-6 right-6 z-40">
        <Link href="/shifts">
          <Button 
            size="lg" 
            className="w-14 h-14 rounded-full shadow-lg hover:scale-105 transition-transform"
            data-testid="button-floating-quick-add"
          >
            <Plus className="w-6 h-6" />
          </Button>
        </Link>
      </div>
    </div>
  );
}
