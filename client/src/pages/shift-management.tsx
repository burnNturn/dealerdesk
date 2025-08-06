import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { ArrowLeft, Clock, Play, Square } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";
import { apiRequest } from "@/lib/queryClient";
import { formatTime, formatDuration, getCurrentTimeBlock } from "@/lib/time-utils";
import type { EmployerWithStats, ShiftWithDowns, InsertShift } from "@shared/schema";

export default function ShiftManagement() {
  const [selectedEmployerId, setSelectedEmployerId] = useState<string>("");
  const [isStartingShift, setIsStartingShift] = useState(false);
  const { toast } = useToast();

  const { data: employers = [], isLoading: employersLoading } = useQuery<EmployerWithStats[]>({
    queryKey: ["/api/employers"],
  });

  const { data: shifts = [], isLoading: shiftsLoading } = useQuery<ShiftWithDowns[]>({
    queryKey: ["/api/shifts", selectedEmployerId],
    enabled: !!selectedEmployerId,
  });

  const { data: activeShift } = useQuery<ShiftWithDowns | null>({
    queryKey: ["/api/shifts/active", selectedEmployerId],
    enabled: !!selectedEmployerId,
  });

  const startShiftMutation = useMutation({
    mutationFn: async (data: InsertShift) => {
      const response = await apiRequest("POST", "/api/shifts", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shifts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/shifts/active"] });
      setIsStartingShift(false);
      toast({ title: "Shift started successfully" });
    },
    onError: (error) => {
      toast({ 
        title: "Failed to start shift", 
        description: error.message,
        variant: "destructive"
      });
    },
  });

  const finalizeShiftMutation = useMutation({
    mutationFn: async ({ shiftId, totalCashOut }: { shiftId: string; totalCashOut: number }) => {
      const response = await apiRequest("POST", `/api/shifts/${shiftId}/finalize`, { totalCashOut });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shifts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/shifts/active"] });
      toast({ title: "Shift finalized successfully" });
    },
    onError: (error) => {
      toast({ 
        title: "Failed to finalize shift", 
        description: error.message,
        variant: "destructive"
      });
    },
  });

  const handleStartShift = () => {
    if (!selectedEmployerId) {
      toast({ title: "Please select an employer", variant: "destructive" });
      return;
    }

    const now = new Date();
    startShiftMutation.mutate({
      employerId: selectedEmployerId,
      clockIn: now.toISOString(),
      notes: null,
    });
  };

  const handleFinalizeShift = (shiftId: string) => {
    const totalCashOut = prompt("Enter total cash out amount:");
    if (totalCashOut === null) return;
    
    const amount = parseFloat(totalCashOut);
    if (isNaN(amount) || amount < 0) {
      toast({ title: "Invalid amount", variant: "destructive" });
      return;
    }

    finalizeShiftMutation.mutate({ shiftId, totalCashOut: amount });
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card shadow-sm border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center h-16 space-x-4">
            <Link href="/">
              <Button variant="ghost" size="icon" data-testid="button-back">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <h1 className="text-xl font-semibold text-foreground">Shift Management</h1>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Employer Selection */}
        <Card className="mb-6" data-testid="card-employer-selection">
          <CardHeader>
            <CardTitle>Select Employer</CardTitle>
          </CardHeader>
          <CardContent>
            <Select value={selectedEmployerId} onValueChange={setSelectedEmployerId}>
              <SelectTrigger data-testid="select-employer">
                <SelectValue placeholder="Choose an employer" />
              </SelectTrigger>
              <SelectContent>
                {employers.map(employer => (
                  <SelectItem key={employer.id} value={employer.id}>
                    {employer.name} - ${employer.baseHourlyRate}/hr
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardContent>
        </Card>

        {selectedEmployerId && (
          <>
            {/* Active Shift or Start New Shift */}
            {activeShift ? (
              <Card className="mb-6" data-testid="card-active-shift">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="flex items-center space-x-2">
                        <div className="active-indicator" />
                        <span>Active Shift</span>
                      </CardTitle>
                      <p className="text-sm text-muted-foreground mt-1">
                        {activeShift.employer.name}
                      </p>
                    </div>
                    <Button 
                      onClick={() => handleFinalizeShift(activeShift.id)}
                      disabled={finalizeShiftMutation.isPending}
                      data-testid="button-finalize-shift"
                    >
                      <Square className="w-4 h-4 mr-2" />
                      Finalize Shift
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-muted/50 rounded-lg p-4">
                      <Label className="text-sm text-muted-foreground">Clock In</Label>
                      <p className="text-lg font-semibold" data-testid="text-clock-in">
                        {formatTime(activeShift.clockIn)}
                      </p>
                    </div>
                    <div className="bg-muted/50 rounded-lg p-4">
                      <Label className="text-sm text-muted-foreground">Duration</Label>
                      <p className="text-lg font-semibold" data-testid="text-duration">
                        {formatDuration(
                          Math.round((new Date().getTime() - new Date(activeShift.clockIn).getTime()) / (1000 * 60))
                        )}
                      </p>
                    </div>
                    <div className="bg-muted/50 rounded-lg p-4">
                      <Label className="text-sm text-muted-foreground">Downs</Label>
                      <p className="text-lg font-semibold" data-testid="text-downs-count">
                        {activeShift.downs.length}
                      </p>
                    </div>
                  </div>

                  <div className="mt-6">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-semibold">Downs</h3>
                      <Link href="/">
                        <Button size="sm" data-testid="button-manage-downs">
                          Manage Downs
                        </Button>
                      </Link>
                    </div>
                    
                    <div className="space-y-2">
                      {activeShift.downs.length === 0 ? (
                        <p className="text-sm text-muted-foreground text-center py-4">
                          No downs recorded yet
                        </p>
                      ) : (
                        activeShift.downs.map(down => (
                          <div key={down.id} className="down-block" data-testid={`down-${down.id}`}>
                            <div className="flex items-center space-x-4">
                              <div className={`w-2 h-2 rounded-full ${
                                down.downType === 'tournament' ? 'tournament-indicator' :
                                down.downType === 'cash_game' ? 'cash-indicator' :
                                'break-indicator'
                              }`} />
                              <div>
                                <p className="font-medium text-foreground">
                                  {formatTime(down.startTime)} - {formatTime(down.endTime)}
                                </p>
                                <p className="text-sm text-muted-foreground">
                                  {down.tableNumber ? `${down.tableNumber} • ` : ''}
                                  {down.downType.replace('_', ' ')}
                                </p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="font-semibold text-foreground">
                                {down.tipAmount ? `$${down.tipAmount}` : 
                                 down.downType === 'tournament' ? 'Pending' : 
                                 '-'}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {down.tipAmount ? 'Tips' : 
                                 down.downType === 'tournament' ? 'Pool payout' : 
                                 'No tips'}
                              </p>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card className="mb-6" data-testid="card-start-shift">
                <CardHeader>
                  <CardTitle>Start New Shift</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div>
                      <Label>Current Time Block</Label>
                      <p className="text-lg font-semibold">
                        {(() => {
                          const block = getCurrentTimeBlock();
                          return `${formatTime(block.start)} - ${formatTime(block.end)}`;
                        })()}
                      </p>
                    </div>
                    <Button 
                      onClick={handleStartShift}
                      disabled={startShiftMutation.isPending}
                      className="w-full"
                      data-testid="button-clock-in"
                    >
                      <Play className="w-4 h-4 mr-2" />
                      {startShiftMutation.isPending ? "Starting..." : "Clock In"}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Recent Shifts */}
            <Card data-testid="card-recent-shifts">
              <CardHeader>
                <CardTitle>Recent Shifts</CardTitle>
              </CardHeader>
              <CardContent>
                {shiftsLoading ? (
                  <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                  </div>
                ) : shifts.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">
                    No shifts recorded yet
                  </p>
                ) : (
                  <div className="space-y-4">
                    {shifts.slice(0, 10).map(shift => (
                      <div key={shift.id} className="border border-border rounded-lg p-4" data-testid={`shift-${shift.id}`}>
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center space-x-4">
                            <div className={`w-3 h-3 rounded-full ${
                              shift.isFinalized ? 'bg-muted-foreground' : 'bg-secondary active-indicator'
                            }`} />
                            <div>
                              <p className="font-medium">
                                {new Date(shift.clockIn).toLocaleDateString()} at {formatTime(shift.clockIn)}
                              </p>
                              <p className="text-sm text-muted-foreground">
                                {shift.isFinalized ? 'Completed' : 'In Progress'} • {shift.downs.length} downs
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="font-semibold">
                              {shift.totalCashOut ? `$${shift.totalCashOut}` : 'Active'}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              {shift.clockOut 
                                ? formatDuration(Math.round((new Date(shift.clockOut).getTime() - new Date(shift.clockIn).getTime()) / (1000 * 60)))
                                : formatDuration(Math.round((new Date().getTime() - new Date(shift.clockIn).getTime()) / (1000 * 60)))
                              }
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </div>
  );
}
