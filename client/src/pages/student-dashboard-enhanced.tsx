import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { GraduationCap, LogOut, Plus, Users, CheckCircle, XCircle, AlertCircle, MessageSquare, DollarSign, TrendingUp } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useWebSocket } from "@/hooks/use-websocket";
import type { Student } from "@shared/schema";

export default function StudentDashboardEnhanced() {
  const [, setLocation] = useLocation();
  const [student, setStudent] = useState<Student | null>(null);
  const [batchCode, setBatchCode] = useState("");
  const [joinStatus, setJoinStatus] = useState<"idle" | "success" | "error">("idle");
  const [joinMessage, setJoinMessage] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  useEffect(() => {
    const stored = localStorage.getItem("classfox_user");
    if (stored) {
      const userData = JSON.parse(stored);
      if (userData.type === "student") {
        setStudent(userData.user);
      } else {
        setLocation("/");
      }
    } else {
      setLocation("/");
    }
  }, [setLocation]);

  // WebSocket connection
  useWebSocket(student?.id, "student", (message) => {
    if (message.type === "batch_joined") {
      toast({
        title: "Successfully Joined!",
        description: `You've been added to ${message.data.batch.name}`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/students", student?.id, "batches"] });
    } else if (message.type === "payment_confirmed") {
      toast({
        title: "Payment Confirmed! ✅",
        description: "Your payment is done",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/students", student?.id, "batches"] });
    } else if (message.type === "new_message") {
      toast({
        title: "New Message",
        description: "You have a new message from your teacher",
      });
    }
  });

  const { data: studentBatches = [], isLoading: batchesLoading } = useQuery<any[]>({
    queryKey: ["/api/students", student?.id, "batches"],
    enabled: !!student?.id,
  });

  const { data: studentPerformances = [], isLoading: performancesLoading } = useQuery<any[]>({
    queryKey: ["/api/students", student?.id, "performances"],
    enabled: !!student?.id,
  });

  const joinBatchMutation = useMutation({
    mutationFn: async (enrollmentData: { batchCode: string; studentId: string }) => {
      const response = await apiRequest("POST", "/api/enrollments", enrollmentData);
      return response.json();
    },
    onSuccess: (data) => {
      setBatchCode("");
      setJoinStatus("success");
      setJoinMessage(`You've been added to ${data.batch.name}`);
      queryClient.invalidateQueries({ queryKey: ["/api/students", student?.id, "batches"] });
      
      setTimeout(() => {
        setJoinStatus("idle");
      }, 5000);
    },
    onError: (error) => {
      setJoinStatus("error");
      setJoinMessage(error instanceof Error ? error.message : "Invalid batch code. Please check the code and try again.");
      
      setTimeout(() => {
        setJoinStatus("idle");
      }, 5000);
    },
  });

  const handleJoinBatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!batchCode.trim()) {
      toast({
        title: "Error",
        description: "Please enter a batch code",
        variant: "destructive",
      });
      return;
    }
    if (!student) return;

    setJoinStatus("idle");
    joinBatchMutation.mutate({
      batchCode: batchCode.trim().toUpperCase(),
      studentId: student.id,
    });
  };

  const handleLogout = () => {
    localStorage.removeItem("classfox_user");
    setLocation("/");
  };

  if (!student) return null;

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  // Calculate payment statistics
  const paidBatches = studentBatches.filter((item: any) => item.paymentStatus === 'paid').length;
  const totalBatches = studentBatches.length;
  const paymentCompletionRate = totalBatches > 0 ? Math.round((paidBatches / totalBatches) * 100) : 0;

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-8 h-8 bg-secondary rounded-lg flex items-center justify-center">
                <GraduationCap className="text-white" size={16} />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-800">ClassFox</h1>
                <p className="text-sm text-slate-500">Student Dashboard</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <p className="text-sm font-medium text-slate-800" data-testid="text-student-name">{student.name}</p>
                <p className="text-xs text-slate-500">
                  ID: <span data-testid="text-student-id">{student.id}</span>
                </p>
              </div>
              <button
                className="text-slate-400 hover:text-slate-600 transition-colors"
                onClick={handleLogout}
                data-testid="button-logout"
              >
                <LogOut size={20} />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 py-6">
        {/* Student Profile Card */}
        <Card className="mb-8">
          <CardContent className="p-6">
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 bg-secondary/10 rounded-full flex items-center justify-center">
                <span className="text-2xl font-bold text-secondary" data-testid="text-student-initials">
                  {getInitials(student.name)}
                </span>
              </div>
              <div className="flex-1">
                <h2 className="text-xl font-semibold text-slate-800" data-testid="text-profile-name">{student.name}</h2>
                <div className="flex items-center space-x-4 text-sm text-slate-600 mt-1">
                  <span>Age: <span data-testid="text-student-age">{student.age}</span></span>
                  <span>Class: <span data-testid="text-student-class">{student.class}</span></span>
                  <span data-testid="text-student-school">{student.school}</span>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm text-slate-600">Total Batches</p>
                <p className="text-2xl font-bold text-secondary" data-testid="text-batch-count">{totalBatches}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-600">Enrolled Batches</p>
                  <p className="text-2xl font-bold text-slate-800">{totalBatches}</p>
                </div>
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                  <Users className="text-primary" size={24} />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-600">Payment Status</p>
                  <p className="text-2xl font-bold text-slate-800">{paymentCompletionRate}%</p>
                </div>
                <div className="w-12 h-12 bg-accent/10 rounded-lg flex items-center justify-center">
                  <DollarSign className="text-accent" size={24} />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-600">Messages</p>
                  <p className="text-2xl font-bold text-slate-800">0</p>
                </div>
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                  <MessageSquare className="text-blue-600" size={24} />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="batches" className="space-y-6">
          <TabsList>
            <TabsTrigger value="batches">My Batches</TabsTrigger>
            <TabsTrigger value="join">Join Batch</TabsTrigger>
            <TabsTrigger value="performance">Performance</TabsTrigger>
            <TabsTrigger value="payments">Payments</TabsTrigger>
          </TabsList>

          <TabsContent value="batches">
            <Card>
              <CardHeader>
                <CardTitle>Your Batches</CardTitle>
              </CardHeader>
              <CardContent>
                {batchesLoading ? (
                  <p>Loading batches...</p>
                ) : studentBatches.length === 0 ? (
                  <div className="text-center py-8" data-testid="empty-batches">
                    <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <GraduationCap className="text-slate-400" size={24} />
                    </div>
                    <h3 className="text-lg font-medium text-slate-800 mb-2">No batches joined yet</h3>
                    <p className="text-slate-600 mb-4">Use the "Join Batch" tab to enter a batch code</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {studentBatches.map((item: any) => (
                      <div
                        key={item.batch.id}
                        className="border border-slate-200 rounded-lg p-4"
                        data-testid={`card-batch-${item.batch.id}`}
                      >
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center space-x-3">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                              item.paymentStatus === 'paid' ? 'bg-green-100' : 'bg-red-100'
                            }`}>
                              {item.paymentStatus === 'paid' ? (
                                <CheckCircle className="text-green-600" size={16} />
                              ) : (
                                <XCircle className="text-red-600" size={16} />
                              )}
                            </div>
                            <div>
                              <h3 className="font-semibold text-slate-800" data-testid={`text-batch-name-${item.batch.id}`}>
                                {item.batch.name}
                              </h3>
                              <p className="text-sm text-slate-600">
                                Teacher: <span data-testid={`text-teacher-name-${item.batch.id}`}>{item.teacher.name}</span>
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <Badge 
                              variant={item.paymentStatus === 'paid' ? 'default' : 'destructive'}
                              className="mb-2"
                            >
                              {item.paymentStatus === 'paid' ? 'Paid ✅' : 'Due ❌'}
                            </Badge>
                            <div className="bg-secondary/10 text-secondary px-3 py-1 rounded-full text-sm font-mono font-medium">
                              <span data-testid={`text-batch-code-${item.batch.id}`}>{item.batch.code}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-4 text-sm text-slate-600">
                            <span>
                              <Users className="inline mr-1" size={14} />
                              Multiple students
                            </span>
                            <span>
                              Joined {new Date(item.batch.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                          <span className="px-2 py-1 bg-secondary/10 text-secondary text-xs rounded-full font-medium">
                            Active
                          </span>
                        </div>

                        {item.paymentStatus === 'due' && (
                          <Alert className="mt-3 border-red-200 bg-red-50">
                            <AlertCircle className="h-4 w-4 text-red-600" />
                            <AlertDescription className="text-red-700">
                              Payment is due for this batch. Please contact your teacher for payment details.
                            </AlertDescription>
                          </Alert>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="join">
            <Card>
              <CardHeader>
                <CardTitle>Join a New Batch</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleJoinBatch} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Batch Code
                    </label>
                    <Input
                      type="text"
                      placeholder="Enter batch code (e.g., MTH10X)"
                      value={batchCode}
                      onChange={(e) => setBatchCode(e.target.value)}
                      className="font-mono tracking-wider"
                      data-testid="input-batch-code"
                    />
                  </div>
                  <Button
                    type="submit"
                    className="w-full"
                    disabled={joinBatchMutation.isPending}
                    data-testid="button-join-batch"
                  >
                    <Plus className="mr-2" size={16} />
                    {joinBatchMutation.isPending ? "Joining..." : "Join Batch"}
                  </Button>
                </form>

                {/* Success Message */}
                {joinStatus === "success" && (
                  <Alert className="mt-4 border-secondary/20 bg-secondary/10" data-testid="alert-join-success">
                    <CheckCircle className="h-4 w-4 text-secondary" />
                    <AlertDescription className="text-secondary font-medium">
                      Successfully joined! {joinMessage}
                    </AlertDescription>
                  </Alert>
                )}

                {/* Error Message */}
                {joinStatus === "error" && (
                  <Alert className="mt-4 border-destructive/20 bg-destructive/10" data-testid="alert-join-error">
                    <AlertCircle className="h-4 w-4 text-destructive" />
                    <AlertDescription className="text-destructive font-medium">
                      Invalid Batch Code. {joinMessage}
                    </AlertDescription>
                  </Alert>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="performance">
            <Card>
              <CardHeader>
                <CardTitle>Performance Overview</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8">
                  <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <TrendingUp className="text-blue-600" size={24} />
                  </div>
                  <h3 className="text-lg font-medium text-slate-800 mb-2">Performance Tracking</h3>
                  <p className="text-slate-600">MCQ test performance and analytics will appear here</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="payments">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Payment Overview</CardTitle>
                  <div className="text-right">
                    <p className="text-sm text-slate-600">Completion Rate</p>
                    <div className="flex items-center space-x-2">
                      <Progress value={paymentCompletionRate} className="w-24" />
                      <span className="text-sm font-medium">{paidBatches}/{totalBatches}</span>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {totalBatches === 0 ? (
                  <div className="text-center py-8">
                    <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <DollarSign className="text-slate-400" size={24} />
                    </div>
                    <h3 className="text-lg font-medium text-slate-800 mb-2">No Payments Yet</h3>
                    <p className="text-slate-600">Join batches to see payment information</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {studentBatches.map((item: any) => (
                      <div key={item.batch.id} className="flex items-center justify-between p-4 border border-slate-200 rounded-lg">
                        <div>
                          <h4 className="font-medium text-slate-800">{item.batch.name}</h4>
                          <p className="text-sm text-slate-600">{item.batch.subject}</p>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Badge variant={item.paymentStatus === 'paid' ? 'default' : 'destructive'}>
                            {item.paymentStatus === 'paid' ? 'Paid ✅' : 'Due ❌'}
                          </Badge>
                          {item.paymentStatus === 'paid' && (
                            <span className="text-xs text-green-600">✓ Payment Complete</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}