import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { GraduationCap, LogOut, Plus, Users, CheckCircle, AlertCircle } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useWebSocket } from "@/hooks/use-websocket";
import type { Student } from "@shared/schema";

export default function StudentDashboard() {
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
    }
  });

  const { data: studentBatches = [], isLoading: batchesLoading } = useQuery<any[]>({
    queryKey: ["/api/students", student?.id, "batches"],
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
      
      // Hide success message after 5 seconds
      setTimeout(() => {
        setJoinStatus("idle");
      }, 5000);
    },
    onError: (error) => {
      setJoinStatus("error");
      setJoinMessage(error instanceof Error ? error.message : "Invalid batch code. Please check the code and try again.");
      
      // Hide error message after 5 seconds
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

  if (!student) {
    return null;
  }

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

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
                <p className="text-2xl font-bold text-secondary" data-testid="text-batch-count">{studentBatches.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Join New Batch */}
        <Card className="mb-8">
          <CardContent className="p-6">
            <h2 className="text-lg font-semibold text-slate-800 mb-4">Join a New Batch</h2>
            <form onSubmit={handleJoinBatch} className="flex space-x-4">
              <Input
                type="text"
                placeholder="Enter batch code (e.g., MTH10X)"
                value={batchCode}
                onChange={(e) => setBatchCode(e.target.value)}
                className="flex-1 focus:ring-2 focus:ring-secondary focus:border-secondary font-mono tracking-wider"
                data-testid="input-batch-code"
              />
              <Button
                type="submit"
                className="bg-secondary text-white hover:bg-secondary/90"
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

        {/* Your Batches */}
        <Card>
          <CardContent className="p-6">
            <div className="mb-6">
              <h2 className="text-lg font-semibold text-slate-800">Your Batches</h2>
            </div>

            {batchesLoading ? (
              <div className="text-center py-8">
                <p className="text-slate-600">Loading batches...</p>
              </div>
            ) : studentBatches.length === 0 ? (
              <div className="text-center py-8" data-testid="empty-batches">
                <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <GraduationCap className="text-slate-400" size={24} />
                </div>
                <h3 className="text-lg font-medium text-slate-800 mb-2">No batches joined yet</h3>
                <p className="text-slate-600 mb-4">Enter a batch code above to join your first batch</p>
              </div>
            ) : (
              <div className="space-y-4">
                {studentBatches.map((item: any) => (
                  <div
                    key={item.batch.id}
                    className="border border-slate-200 rounded-lg p-4 hover:border-slate-300 transition-colors"
                    data-testid={`card-batch-${item.batch.id}`}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <h3 className="font-semibold text-slate-800" data-testid={`text-batch-name-${item.batch.id}`}>
                          {item.batch.name}
                        </h3>
                        <p className="text-sm text-slate-600">
                          Teacher: <span data-testid={`text-teacher-name-${item.batch.id}`}>{item.teacher.name}</span>
                        </p>
                      </div>
                      <div className="text-right">
                        <div className="bg-secondary/10 text-secondary px-3 py-1 rounded-full text-sm font-mono font-medium">
                          <span data-testid={`text-batch-code-${item.batch.id}`}>{item.batch.code}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <span className="text-sm text-slate-600">
                          <Users className="inline mr-1" size={14} />
                          <span>Multiple</span> students
                        </span>
                        <span className="text-xs text-slate-500">
                          Joined {new Date(item.batch.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <span className="px-2 py-1 bg-secondary/10 text-secondary text-xs rounded-full font-medium">
                        Active
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
