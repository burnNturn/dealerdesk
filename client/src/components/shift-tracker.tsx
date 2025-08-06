import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Play, Square, Plus, Edit, Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";
import { apiRequest } from "@/lib/queryClient";
import { formatTime, formatDuration, getCurrentTimeBlock, generateTimeBlocks } from "@/lib/time-utils";
import DownLogger from "./down-logger";
import type { ShiftWithDowns, InsertDown, Down } from "@shared/schema";

interface ShiftTrackerProps {
  shift: ShiftWithDowns;
  employerId: string;
}

export default function ShiftTracker({ shift, employerId }: ShiftTrackerProps) {
  const [showAddDown, setShowAddDown] = useState(false);
  const [editingDown, setEditingDown] = useState<Down | null>(null);
  const [finalizeAmount, setFinalizeAmount] = useState("");
  const [showFinalizeDialog, setShowFinalizeDialog] = useState(false);
  const { toast } = useToast();

  const finalizeShiftMutation = useMutation({
    mutationFn: async (totalCashOut: number) => {
      const response = await apiRequest("POST", `/api/shifts/${shift.id}/finalize`, { totalCashOut });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shifts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/shifts/active"] });
      setShowFinalizeDialog(false);
      setFinalizeAmount("");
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

  const deleteDownMutation = useMutation({
    mutationFn: async (downId: string) => {
      const response = await apiRequest("DELETE", `/api/downs/${downId}`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shifts", employerId] });
      queryClient.invalidateQueries({ queryKey: ["/api/shifts/active"] });
      toast({ title: "Down removed successfully" });
    },
    onError: (error) => {
      toast({ 
        title: "Failed to remove down", 
        description: error.message,
        variant: "destructive"
      });
    },
  });

  const handleFinalizeShift = () => {
    const amount = parseFloat(finalizeAmount);
    if (isNaN(amount) || amount < 0) {
      toast({ title: "Please enter a valid amount", variant: "destructive" });
      return;
    }
    finalizeShiftMutation.mutate(amount);
  };

  const calculateTotalTips = () => {
    return shift.downs
      .filter(down => down.tipAmount)
      .reduce((total, down) => total + parseFloat(down.tipAmount!), 0);
  };

  const currentDuration = Math.round((new Date().getTime() - new Date(shift.clockIn).getTime()) / (1000 * 60));
  const totalTips = calculateTotalTips();

  return (
    <>
      <Card data-testid="card-shift-tracker">
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center space-x-2">
                <div className="active-indicator" />
                <span>Current Shift</span>
              </CardTitle>
              <p className="text-sm text-muted-foreground mt-1">{shift.employer.name}</p>
            </div>
            <div className="flex items-center space-x-3">
              <Badge variant="secondary" className="flex items-center space-x-2">
                <span>Live</span>
              </Badge>
              <Button 
                onClick={() => setShowFinalizeDialog(true)}
                data-testid="button-finalize-shift"
              >
                <Square className="w-4 h-4 mr-2" />
                Finalize Shift
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="bg-muted/50 rounded-lg p-4">
              <Label className="text-sm text-muted-foreground font-medium">Clock In</Label>
              <p className="text-lg font-semibold text-foreground" data-testid="text-clock-in">
                {formatTime(shift.clockIn)}
              </p>
            </div>
            <div className="bg-muted/50 rounded-lg p-4">
              <Label className="text-sm text-muted-foreground font-medium">Duration</Label>
              <p className="text-lg font-semibold text-foreground" data-testid="text-duration">
                {formatDuration(currentDuration)}
              </p>
            </div>
            <div className="bg-muted/50 rounded-lg p-4">
              <Label className="text-sm text-muted-foreground font-medium">Total Tips</Label>
              <p className="text-lg font-semibold text-foreground" data-testid="text-total-tips">
                ${totalTips.toFixed(2)}
              </p>
            </div>
          </div>

          {/* Current Time Block */}
          <div className="bg-accent/5 border-l-4 border-accent rounded-lg p-4 mb-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-foreground">
                Current Time Block ({(() => {
                  const block = getCurrentTimeBlock();
                  return `${formatTime(block.start)} - ${formatTime(block.end)}`;
                })()})
              </h3>
              <Button
                size="sm"
                onClick={() => setShowAddDown(true)}
                data-testid="button-log-down"
              >
                <Plus className="w-4 h-4 mr-2" />
                Log Down
              </Button>
            </div>
          </div>

          {/* Down History */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-foreground">Today's Downs</h3>
              <span className="text-sm text-muted-foreground">
                {shift.downs.length} total
              </span>
            </div>
            
            <div className="space-y-2">
              {shift.downs.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <p>No downs recorded yet</p>
                  <Button 
                    variant="outline" 
                    className="mt-2" 
                    onClick={() => setShowAddDown(true)}
                    data-testid="button-add-first-down"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add First Down
                  </Button>
                </div>
              ) : (
                shift.downs.map(down => (
                  <div key={down.id} className="down-block group" data-testid={`down-${down.id}`}>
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
                          {down.tableNumber && `${down.tableNumber} • `}
                          {down.downType.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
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
                      <div className="opacity-0 group-hover:opacity-100 transition-opacity flex space-x-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => setEditingDown(down)}
                          data-testid={`button-edit-${down.id}`}
                        >
                          <Edit className="h-3 w-3" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:text-destructive"
                          onClick={() => deleteDownMutation.mutate(down.id)}
                          data-testid={`button-delete-${down.id}`}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Add/Edit Down Dialog */}
      <DownLogger
        isOpen={showAddDown || !!editingDown}
        onClose={() => {
          setShowAddDown(false);
          setEditingDown(null);
        }}
        shiftId={shift.id}
        employerId={employerId}
        editingDown={editingDown}
      />

      {/* Finalize Shift Dialog */}
      <Dialog open={showFinalizeDialog} onOpenChange={setShowFinalizeDialog}>
        <DialogContent data-testid="dialog-finalize-shift">
          <DialogHeader>
            <DialogTitle>Finalize Shift</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="total-cashout">Total Cash Out Amount</Label>
              <Input
                id="total-cashout"
                type="number"
                step="0.01"
                placeholder="0.00"
                value={finalizeAmount}
                onChange={(e) => setFinalizeAmount(e.target.value)}
                data-testid="input-total-cashout"
              />
            </div>
            
            <div className="bg-muted/50 rounded-lg p-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">Duration:</span>
                  <span className="ml-2 font-medium">{formatDuration(currentDuration)}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Recorded Tips:</span>
                  <span className="ml-2 font-medium">${totalTips.toFixed(2)}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Total Downs:</span>
                  <span className="ml-2 font-medium">{shift.downs.length}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Cash Downs:</span>
                  <span className="ml-2 font-medium">
                    {shift.downs.filter(d => d.downType === 'cash_game').length}
                  </span>
                </div>
              </div>
            </div>
            
            <div className="flex justify-end space-x-2">
              <Button 
                variant="outline" 
                onClick={() => setShowFinalizeDialog(false)}
                data-testid="button-cancel-finalize"
              >
                Cancel
              </Button>
              <Button 
                onClick={handleFinalizeShift}
                disabled={finalizeShiftMutation.isPending || !finalizeAmount}
                data-testid="button-confirm-finalize"
              >
                {finalizeShiftMutation.isPending ? "Finalizing..." : "Finalize Shift"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
