import { useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";
import { apiRequest } from "@/lib/queryClient";
import { getCurrentTimeBlock } from "@/lib/time-utils";
import { insertDownSchema, type Down } from "@shared/schema";

const downFormSchema = insertDownSchema.extend({
  tipAmount: z.string().optional(),
}).omit({
  isCompleted: true,
});

type DownFormData = z.infer<typeof downFormSchema>;

interface DownLoggerProps {
  isOpen: boolean;
  onClose: () => void;
  shiftId: string;
  employerId: string;
  editingDown?: Down | null;
}

const DOWN_TYPES = [
  { value: "cash_game", label: "Cash Game" },
  { value: "tournament", label: "Tournament" },
  { value: "break", label: "Break" },
  { value: "dead_spread", label: "Dead Spread" },
  { value: "brush_break", label: "Brush Break" },
];

const TABLES = Array.from({ length: 20 }, (_, i) => `Table ${i + 1}`);

export default function DownLogger({ isOpen, onClose, shiftId, employerId, editingDown }: DownLoggerProps) {
  const { toast } = useToast();
  
  const form = useForm<DownFormData>({
    resolver: zodResolver(downFormSchema),
    defaultValues: {
      shiftId,
      startTime: "",
      endTime: "",
      downType: "cash_game",
      tableNumber: "",
      tipAmount: "",
      notes: "",
    },
  });

  const createDownMutation = useMutation({
    mutationFn: async (data: DownFormData) => {
      // Convert tipAmount to number if provided and not empty
      const processedData = {
        ...data,
        tipAmount: data.tipAmount && data.tipAmount !== "" ? data.tipAmount : undefined,
        isCompleted: true,
      };
      
      if (editingDown) {
        const response = await apiRequest("PATCH", `/api/downs/${editingDown.id}`, processedData);
        return response.json();
      } else {
        const response = await apiRequest("POST", "/api/downs", processedData);
        return response.json();
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shifts", employerId] });
      queryClient.invalidateQueries({ queryKey: ["/api/shifts/active"] });
      form.reset();
      onClose();
      toast({ 
        title: editingDown ? "Down updated successfully" : "Down logged successfully" 
      });
    },
    onError: (error) => {
      toast({ 
        title: editingDown ? "Failed to update down" : "Failed to log down", 
        description: error.message,
        variant: "destructive"
      });
    },
  });

  // Set form values when dialog opens
  useEffect(() => {
    if (isOpen) {
      if (editingDown) {
        // Editing existing down
        form.reset({
          shiftId: editingDown.shiftId,
          startTime: new Date(editingDown.startTime).toISOString().slice(0, 16),
          endTime: new Date(editingDown.endTime).toISOString().slice(0, 16),
          downType: editingDown.downType,
          tableNumber: editingDown.tableNumber || "",
          tipAmount: editingDown.tipAmount || "",
          notes: editingDown.notes || "",
        });
      } else {
        // Creating new down with current time block
        const timeBlock = getCurrentTimeBlock();
        form.reset({
          shiftId,
          startTime: timeBlock.start.toISOString().slice(0, 16),
          endTime: timeBlock.end.toISOString().slice(0, 16),
          downType: "cash_game",
          tableNumber: "",
          tipAmount: "",
          notes: "",
        });
      }
    }
  }, [isOpen, editingDown, shiftId, form]);

  const onSubmit = (data: DownFormData) => {
    createDownMutation.mutate(data);
  };

  const watchedDownType = form.watch("downType");
  const showTipInput = watchedDownType === "cash_game";

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md" data-testid="dialog-down-logger">
        <DialogHeader>
          <DialogTitle>
            {editingDown ? "Edit Down" : "Log New Down"}
          </DialogTitle>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="startTime"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Start Time</FormLabel>
                    <FormControl>
                      <Input 
                        type="datetime-local" 
                        {...field}
                        data-testid="input-start-time"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="endTime"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>End Time</FormLabel>
                    <FormControl>
                      <Input 
                        type="datetime-local" 
                        {...field}
                        data-testid="input-end-time"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            
            <FormField
              control={form.control}
              name="downType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Down Type</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="select-down-type">
                        <SelectValue placeholder="Select down type" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {DOWN_TYPES.map(type => (
                        <SelectItem key={type.value} value={type.value}>
                          {type.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="tableNumber"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Table Number</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value || ""}>
                    <FormControl>
                      <SelectTrigger data-testid="select-table-number">
                        <SelectValue placeholder="Select table" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {TABLES.map(table => (
                        <SelectItem key={table} value={table}>
                          {table}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            {showTipInput && (
              <FormField
                control={form.control}
                name="tipAmount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tips ($)</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        step="0.01" 
                        min="0"
                        placeholder="0.00" 
                        {...field}
                        data-testid="input-tip-amount"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
            
            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes (Optional)</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="Additional notes..." 
                      {...field}
                      value={field.value || ""}
                      data-testid="input-notes"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <div className="flex justify-end space-x-2">
              <Button 
                type="button" 
                variant="outline" 
                onClick={onClose}
                data-testid="button-cancel-down"
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={createDownMutation.isPending}
                data-testid="button-save-down"
              >
                {createDownMutation.isPending 
                  ? (editingDown ? "Updating..." : "Saving...") 
                  : (editingDown ? "Update Down" : "Log Down")
                }
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
