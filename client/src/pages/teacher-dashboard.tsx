import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { GraduationCap, LogOut, Ungroup, University, Activity, Plus, Users, Copy, ArrowRight, CheckCircle, XCircle, MessageSquare, Send, DollarSign } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useWebSocket } from "@/hooks/use-websocket";
import type { Teacher } from "@shared/schema";

export default function TeacherDashboard() {
  const [, setLocation] = useLocation();
  const [teacher, setTeacher] = useState<Teacher | null>(null);
  const [batchName, setBatchName] = useState("");
  const [subject, setSubject] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  useEffect(() => {
    const stored = localStorage.getItem("classfox_user");
    if (stored) {
      const userData = JSON.parse(stored);
      if (userData.type === "teacher") {
        setTeacher(userData.user);
      } else {
        setLocation("/");
      }
    } else {
      setLocation("/");
    }
  }, [setLocation]);

  // WebSocket connection
  useWebSocket(teacher?.id, "teacher", (message) => {
    if (message.type === "student_joined") {
      toast({
        title: "Student Joined!",
        description: `${message.data.student.name} joined ${message.data.batch.name}`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/teachers", teacher?.id, "batches"] });
    }
  });

  const { data: batches = [], isLoading: batchesLoading } = useQuery<any[]>({
    queryKey: ["/api/teachers", teacher?.id, "batches"],
    enabled: !!teacher?.id,
  });

  const createBatchMutation = useMutation({
    mutationFn: async (batchData: { name: string; subject: string; teacherId: string }) => {
      const response = await apiRequest("POST", "/api/batches", batchData);
      return response.json();
    },
    onSuccess: () => {
      setBatchName("");
      setSubject("");
      queryClient.invalidateQueries({ queryKey: ["/api/teachers", teacher?.id, "batches"] });
      toast({
        title: "Success!",
        description: "Batch created successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to create batch",
        variant: "destructive",
      });
    },
  });

  const handleCreateBatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!batchName.trim() || !subject || !teacher) {
      toast({
        title: "Error",
        description: "Please fill in all fields",
        variant: "destructive",
      });
      return;
    }
    createBatchMutation.mutate({
      name: batchName.trim(),
      subject,
      teacherId: teacher.id,
    });
  };

  const copyBatchCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast({
      title: "Copied!",
      description: "Batch code copied to clipboard",
    });
  };

  const handleLogout = () => {
    localStorage.removeItem("classfox_user");
    setLocation("/");
  };

  if (!teacher) {
    return null;
  }

  const totalBatches = batches.length;
  const totalStudents = batches.reduce((sum: number, batch: any) => sum + (batch.studentCount || 0), 0);
  const activeBatches = batches.filter((batch: any) => (batch.studentCount || 0) > 0).length;

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                <GraduationCap className="text-white" size={16} />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-800">ClassFox</h1>
                <p className="text-sm text-slate-500">Teacher Dashboard</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <p className="text-sm font-medium text-slate-800" data-testid="text-teacher-name">{teacher.name}</p>
                <p className="text-xs text-slate-500">
                  ID: <span data-testid="text-teacher-id">{teacher.id}</span>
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
      <main className="max-w-6xl mx-auto px-4 py-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-600">Total Batches</p>
                  <p className="text-2xl font-bold text-slate-800" data-testid="text-total-batches">{totalBatches}</p>
                </div>
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                  <Ungroup className="text-primary" size={24} />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-600">Total Students</p>
                  <p className="text-2xl font-bold text-slate-800" data-testid="text-total-students">{totalStudents}</p>
                </div>
                <div className="w-12 h-12 bg-secondary/10 rounded-lg flex items-center justify-center">
                  <University className="text-secondary" size={24} />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-600">Active Batches</p>
                  <p className="text-2xl font-bold text-slate-800" data-testid="text-active-batches">{activeBatches}</p>
                </div>
                <div className="w-12 h-12 bg-accent/10 rounded-lg flex items-center justify-center">
                  <Activity className="text-accent" size={24} />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Create New Batch */}
        <Card className="mb-8">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-slate-800">Create New Batch</h2>
            </div>
            <form onSubmit={handleCreateBatch} className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Input
                type="text"
                placeholder="Batch name (e.g., Math Grade 10)"
                value={batchName}
                onChange={(e) => setBatchName(e.target.value)}
                className="focus:ring-2 focus:ring-primary focus:border-primary"
                data-testid="input-batch-name"
              />
              <Select value={subject} onValueChange={setSubject}>
                <SelectTrigger className="focus:ring-2 focus:ring-primary focus:border-primary" data-testid="select-subject">
                  <SelectValue placeholder="Select Subject" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Mathematics">Mathematics</SelectItem>
                  <SelectItem value="Science">Science</SelectItem>
                  <SelectItem value="Physics">Physics</SelectItem>
                  <SelectItem value="Chemistry">Chemistry</SelectItem>
                  <SelectItem value="Biology">Biology</SelectItem>
                  <SelectItem value="English">English</SelectItem>
                  <SelectItem value="History">History</SelectItem>
                  <SelectItem value="Geography">Geography</SelectItem>
                </SelectContent>
              </Select>
              <Button
                type="submit"
                className="bg-primary text-white hover:bg-primary/90"
                disabled={createBatchMutation.isPending}
                data-testid="button-create-batch"
              >
                <Plus className="mr-2" size={16} />
                {createBatchMutation.isPending ? "Creating..." : "Create Batch"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Batches List */}
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold text-slate-800">Your Batches</h2>
              <div className="flex items-center space-x-2 text-sm text-slate-500">
                <div className="w-2 h-2 bg-secondary rounded-full animate-pulse"></div>
                <span>Live updates</span>
              </div>
            </div>

            {batchesLoading ? (
              <div className="text-center py-8">
                <p className="text-slate-600">Loading batches...</p>
              </div>
            ) : batches.length === 0 ? (
              <div className="text-center py-8" data-testid="empty-batches">
                <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Ungroup className="text-slate-400" size={24} />
                </div>
                <h3 className="text-lg font-medium text-slate-800 mb-2">No batches created yet</h3>
                <p className="text-slate-600 mb-4">Create your first batch above to get started</p>
              </div>
            ) : (
              <div className="space-y-4">
                {batches.map((batch: any) => (
                  <div
                    key={batch.id}
                    className="border border-slate-200 rounded-lg p-4 hover:border-slate-300 transition-colors"
                    data-testid={`card-batch-${batch.id}`}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <h3 className="font-semibold text-slate-800" data-testid={`text-batch-name-${batch.id}`}>{batch.name}</h3>
                        <p className="text-sm text-slate-600" data-testid={`text-batch-subject-${batch.id}`}>{batch.subject}</p>
                      </div>
                      <div className="text-right">
                        <div className="bg-primary/10 text-primary px-3 py-1 rounded-full text-sm font-mono font-medium">
                          <span data-testid={`text-batch-code-${batch.id}`}>{batch.code}</span>
                          <button
                            className="ml-2 text-primary hover:text-primary/80"
                            onClick={() => copyBatchCode(batch.code)}
                            data-testid={`button-copy-code-${batch.id}`}
                          >
                            <Copy size={12} />
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <span className="text-sm text-slate-600">
                          <Users className="inline mr-1" size={14} />
                          <span data-testid={`text-student-count-${batch.id}`}>{batch.studentCount}</span> students
                        </span>
                        <span className="text-xs text-slate-500">
                          Created {new Date(batch.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <button className="text-primary hover:text-primary/80 text-sm font-medium">
                        View Students <ArrowRight className="inline ml-1" size={12} />
                      </button>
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
