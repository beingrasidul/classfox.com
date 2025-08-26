import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { GraduationCap, LogOut, Plus, Users, Copy, CheckCircle, XCircle, MessageSquare, Send, DollarSign, TrendingUp } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useWebSocket } from "@/hooks/use-websocket";
import type { Teacher } from "@shared/schema";

export default function TeacherDashboardEnhanced() {
  const [, setLocation] = useLocation();
  const [teacher, setTeacher] = useState<Teacher | null>(null);
  const [batchName, setBatchName] = useState("");
  const [subject, setSubject] = useState("");
  const [selectedBatchId, setSelectedBatchId] = useState<string | null>(null);
  const [messageContent, setMessageContent] = useState("");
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
    } else if (message.type === "new_message") {
      toast({
        title: "New Message",
        description: "You have a new message",
      });
    }
  });

  const { data: batches = [], isLoading: batchesLoading } = useQuery<any[]>({
    queryKey: ["/api/teachers", teacher?.id, "batches"],
    enabled: !!teacher?.id,
  });

  const { data: batchStudents, isLoading: studentsLoading } = useQuery<any>({
    queryKey: ["/api/batches", selectedBatchId, "students"],
    enabled: !!selectedBatchId,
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
  });

  const updatePaymentMutation = useMutation({
    mutationFn: async ({ batchId, studentId, status }: { batchId: string; studentId: string; status: 'paid' | 'due' }) => {
      const response = await apiRequest("PATCH", `/api/enrollments/${batchId}/${studentId}/payment`, { status });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/batches", selectedBatchId, "students"] });
      toast({
        title: "Success!",
        description: "Payment status updated successfully",
      });
    },
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (messageData: { fromId: string; toId: string; batchId: string; content: string; type?: string }) => {
      const response = await apiRequest("POST", "/api/messages", messageData);
      return response.json();
    },
    onSuccess: () => {
      setMessageContent("");
      toast({
        title: "Message Sent!",
        description: "Your message has been sent successfully",
      });
    },
  });

  const handleCreateBatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!batchName.trim() || !subject || !teacher) return;
    createBatchMutation.mutate({
      name: batchName.trim(),
      subject,
      teacherId: teacher.id,
    });
  };

  const handleUpdatePayment = (studentId: string, status: 'paid' | 'due') => {
    if (!selectedBatchId) return;
    updatePaymentMutation.mutate({ batchId: selectedBatchId, studentId, status });
  };

  const sendReminderToStudent = (studentId: string) => {
    if (!teacher || !selectedBatchId) return;
    sendMessageMutation.mutate({
      fromId: teacher.id,
      toId: studentId,
      batchId: selectedBatchId,
      content: "Payment reminder: Please complete your payment for this batch.",
      type: "reminder"
    });
  };

  const sendBroadcastMessage = () => {
    if (!teacher || !selectedBatchId || !messageContent.trim()) return;
    
    // Send to all students in the batch
    batchStudents?.students?.forEach((student: any) => {
      sendMessageMutation.mutate({
        fromId: teacher.id,
        toId: student.id,
        batchId: selectedBatchId,
        content: messageContent.trim(),
        type: "text"
      });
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

  if (!teacher) return null;

  // Calculate statistics
  const totalBatches = batches.length;
  const totalStudents = batches.reduce((sum: number, batch: any) => sum + (batch.studentCount || 0), 0);
  const paidStudents = batchStudents?.students?.filter((student: any) => student.paymentStatus === 'paid').length || 0;
  const totalBatchStudents = batchStudents?.students?.length || 0;
  const paymentProgress = totalBatchStudents > 0 ? Math.round((paidStudents / totalBatchStudents) * 100) : 0;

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
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-600">Total Batches</p>
                  <p className="text-2xl font-bold text-slate-800" data-testid="text-total-batches">{totalBatches}</p>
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
                  <p className="text-sm font-medium text-slate-600">Total Students</p>
                  <p className="text-2xl font-bold text-slate-800" data-testid="text-total-students">{totalStudents}</p>
                </div>
                <div className="w-12 h-12 bg-secondary/10 rounded-lg flex items-center justify-center">
                  <GraduationCap className="text-secondary" size={24} />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-600">Payment Progress</p>
                  <p className="text-2xl font-bold text-slate-800">{paymentProgress}%</p>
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
            <TabsTrigger value="students">Manage Students</TabsTrigger>
            <TabsTrigger value="messages">Messages</TabsTrigger>
          </TabsList>

          <TabsContent value="batches">
            {/* Create New Batch */}
            <Card className="mb-8">
              <CardHeader>
                <CardTitle>Create New Batch</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCreateBatch} className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Input
                    type="text"
                    placeholder="Batch name (e.g., Math Grade 10)"
                    value={batchName}
                    onChange={(e) => setBatchName(e.target.value)}
                    data-testid="input-batch-name"
                  />
                  <Select value={subject} onValueChange={setSubject}>
                    <SelectTrigger data-testid="select-subject">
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
              <CardHeader>
                <CardTitle>Your Batches</CardTitle>
              </CardHeader>
              <CardContent>
                {batchesLoading ? (
                  <p>Loading batches...</p>
                ) : batches.length === 0 ? (
                  <p className="text-center py-8 text-slate-600">No batches created yet</p>
                ) : (
                  <div className="space-y-4">
                    {batches.map((batch: any) => (
                      <div
                        key={batch.id}
                        className="border border-slate-200 rounded-lg p-4"
                        data-testid={`card-batch-${batch.id}`}
                      >
                        <div className="flex items-center justify-between mb-3">
                          <div>
                            <h3 className="font-semibold text-slate-800">{batch.name}</h3>
                            <p className="text-sm text-slate-600">{batch.subject}</p>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Badge variant="outline" className="font-mono">
                              {batch.code}
                              <button
                                className="ml-2"
                                onClick={() => copyBatchCode(batch.code)}
                              >
                                <Copy size={12} />
                              </button>
                            </Badge>
                            <Button
                              size="sm"
                              onClick={() => setSelectedBatchId(batch.id)}
                              data-testid={`button-manage-${batch.id}`}
                            >
                              Manage
                            </Button>
                          </div>
                        </div>
                        <div className="flex items-center space-x-4 text-sm text-slate-600">
                          <span>{batch.studentCount} students</span>
                          <span>Created {new Date(batch.createdAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="students">
            {selectedBatchId ? (
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>Student Management</CardTitle>
                    {totalBatchStudents > 0 && (
                      <div className="text-right">
                        <p className="text-sm text-slate-600">Payment Progress</p>
                        <div className="flex items-center space-x-2">
                          <Progress value={paymentProgress} className="w-24" />
                          <span className="text-sm font-medium">{paidStudents}/{totalBatchStudents}</span>
                        </div>
                      </div>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  {studentsLoading ? (
                    <p>Loading students...</p>
                  ) : !batchStudents?.students?.length ? (
                    <p className="text-center py-8 text-slate-600">No students in this batch yet</p>
                  ) : (
                    <div className="space-y-4">
                      {batchStudents.students.map((student: any) => (
                        <div key={student.id} className="flex items-center justify-between p-4 border border-slate-200 rounded-lg">
                          <div className="flex items-center space-x-4">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                              student.paymentStatus === 'paid' ? 'bg-green-100' : 'bg-red-100'
                            }`}>
                              {student.paymentStatus === 'paid' ? (
                                <CheckCircle className="text-green-600" size={16} />
                              ) : (
                                <XCircle className="text-red-600" size={16} />
                              )}
                            </div>
                            <div>
                              <p className="font-medium text-slate-800">{student.name}</p>
                              <p className="text-sm text-slate-600">Age: {student.age} | Class: {student.class}</p>
                              <p className="text-xs text-slate-500">{student.school}</p>
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Badge variant={student.paymentStatus === 'paid' ? 'default' : 'destructive'}>
                              {student.paymentStatus === 'paid' ? 'Paid ✓' : 'Due ✗'}
                            </Badge>
                            {student.paymentStatus === 'due' && (
                              <>
                                <Button
                                  size="sm"
                                  onClick={() => handleUpdatePayment(student.id, 'paid')}
                                  disabled={updatePaymentMutation.isPending}
                                >
                                  Mark Paid
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => sendReminderToStudent(student.id)}
                                  disabled={sendMessageMutation.isPending}
                                >
                                  Send Reminder
                                </Button>
                              </>
                            )}
                            {student.paymentStatus === 'paid' && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleUpdatePayment(student.id, 'due')}
                                disabled={updatePaymentMutation.isPending}
                              >
                                Mark Due
                              </Button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="text-center py-8">
                  <p className="text-slate-600">Select a batch from the "My Batches" tab to manage students</p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="messages">
            <Card>
              <CardHeader>
                <CardTitle>Send Message to Batch</CardTitle>
              </CardHeader>
              <CardContent>
                {selectedBatchId ? (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Message Content
                      </label>
                      <Input
                        placeholder="Type your message to all students in this batch..."
                        value={messageContent}
                        onChange={(e) => setMessageContent(e.target.value)}
                        data-testid="input-message-content"
                      />
                    </div>
                    <Button
                      onClick={sendBroadcastMessage}
                      disabled={!messageContent.trim() || sendMessageMutation.isPending}
                      data-testid="button-send-message"
                    >
                      <Send className="mr-2" size={16} />
                      {sendMessageMutation.isPending ? "Sending..." : "Send to All Students"}
                    </Button>
                  </div>
                ) : (
                  <p className="text-center py-8 text-slate-600">
                    Select a batch to send messages to students
                  </p>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}