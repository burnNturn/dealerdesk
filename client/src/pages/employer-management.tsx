import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { ArrowLeft, Plus, Building2, DollarSign, Clock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";
import { apiRequest } from "@/lib/queryClient";
import { formatCurrency } from "@/lib/time-utils";
import { insertEmployerSchema, type InsertEmployer, type EmployerWithStats } from "@shared/schema";

export default function EmployerManagement() {
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const { toast } = useToast();

  const { data: employers = [], isLoading } = useQuery<EmployerWithStats[]>({
    queryKey: ["/api/employers"],
  });

  const form = useForm<InsertEmployer>({
    resolver: zodResolver(insertEmployerSchema),
    defaultValues: {
      name: "",
      baseHourlyRate: "15.00",
      isActive: true,
    },
  });

  const createEmployerMutation = useMutation({
    mutationFn: async (data: InsertEmployer) => {
      const response = await apiRequest("POST", "/api/employers", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/employers"] });
      setIsAddDialogOpen(false);
      form.reset();
      toast({ title: "Employer added successfully" });
    },
    onError: (error) => {
      toast({ 
        title: "Failed to add employer", 
        description: error.message,
        variant: "destructive"
      });
    },
  });

  const updateEmployerMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<InsertEmployer> }) => {
      const response = await apiRequest("PATCH", `/api/employers/${id}`, updates);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/employers"] });
      toast({ title: "Employer updated successfully" });
    },
    onError: (error) => {
      toast({ 
        title: "Failed to update employer", 
        description: error.message,
        variant: "destructive"
      });
    },
  });

  const onSubmit = (data: InsertEmployer) => {
    createEmployerMutation.mutate(data);
  };

  const handleToggleActive = (id: string, isActive: boolean) => {
    updateEmployerMutation.mutate({ id, updates: { isActive } });
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card shadow-sm border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <Link href="/">
                <Button variant="ghost" size="icon" data-testid="button-back">
                  <ArrowLeft className="h-5 w-5" />
                </Button>
              </Link>
              <h1 className="text-xl font-semibold text-foreground">Employer Management</h1>
            </div>
            
            <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
              <DialogTrigger asChild>
                <Button data-testid="button-add-employer">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Employer
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add New Employer</DialogTitle>
                </DialogHeader>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Employer Name</FormLabel>
                          <FormControl>
                            <Input placeholder="Casino Name" {...field} data-testid="input-employer-name" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="baseHourlyRate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Base Hourly Rate</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              step="0.01" 
                              min="0" 
                              placeholder="15.00" 
                              {...field} 
                              data-testid="input-hourly-rate"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="isActive"
                      render={({ field }) => (
                        <FormItem className="flex items-center justify-between">
                          <FormLabel>Active Employer</FormLabel>
                          <FormControl>
                            <Switch
                              checked={field.value}
                              onCheckedChange={field.onChange}
                              data-testid="switch-is-active"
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
                        onClick={() => setIsAddDialogOpen(false)}
                        data-testid="button-cancel"
                      >
                        Cancel
                      </Button>
                      <Button 
                        type="submit" 
                        disabled={createEmployerMutation.isPending}
                        data-testid="button-save-employer"
                      >
                        {createEmployerMutation.isPending ? "Adding..." : "Add Employer"}
                      </Button>
                    </div>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {isLoading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="text-muted-foreground mt-4">Loading employers...</p>
          </div>
        ) : employers.length === 0 ? (
          <Card data-testid="card-no-employers">
            <CardContent className="text-center py-12">
              <Building2 className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
              <h2 className="text-xl font-semibold mb-2">No Employers Added</h2>
              <p className="text-muted-foreground mb-6">
                Add your first employer to start tracking your shifts and earnings
              </p>
              <Button onClick={() => setIsAddDialogOpen(true)} data-testid="button-add-first-employer">
                <Plus className="w-4 h-4 mr-2" />
                Add Your First Employer
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {employers.map(employer => (
              <Card key={employer.id} className="employer-card" data-testid={`card-employer-${employer.id}`}>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center space-x-2">
                      <Building2 className="h-5 w-5 text-primary" />
                      <span>{employer.name}</span>
                    </CardTitle>
                    <Switch
                      checked={employer.isActive}
                      onCheckedChange={(checked) => handleToggleActive(employer.id, checked)}
                      disabled={updateEmployerMutation.isPending}
                      data-testid={`switch-active-${employer.id}`}
                    />
                  </div>
                </CardHeader>
                
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <DollarSign className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm text-muted-foreground">Hourly Rate</span>
                      </div>
                      <span className="font-semibold" data-testid={`text-rate-${employer.id}`}>
                        {formatCurrency(employer.baseHourlyRate)}/hr
                      </span>
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <Clock className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm text-muted-foreground">Total Hours</span>
                      </div>
                      <span className="font-semibold" data-testid={`text-hours-${employer.id}`}>
                        {employer.totalHours?.toFixed(1) || '0'}h
                      </span>
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <DollarSign className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm text-muted-foreground">Total Earned</span>
                      </div>
                      <span className="font-semibold text-secondary" data-testid={`text-earnings-${employer.id}`}>
                        {formatCurrency(employer.totalEarnings || 0)}
                      </span>
                    </div>
                    
                    {employer.activeShifts && employer.activeShifts > 0 && (
                      <div className="mt-4 p-2 bg-secondary/10 rounded-lg">
                        <div className="flex items-center space-x-2">
                          <div className="active-indicator" />
                          <span className="text-sm font-medium text-secondary">
                            {employer.activeShifts} active shift{employer.activeShifts > 1 ? 's' : ''}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
