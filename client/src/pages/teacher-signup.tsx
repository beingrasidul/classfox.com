import { useState } from "react";
import { useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Presentation } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Teacher } from "@shared/schema";

export default function TeacherSignup() {
  const [, setLocation] = useLocation();
  const [name, setName] = useState("");
  const { toast } = useToast();

  const createTeacherMutation = useMutation({
    mutationFn: async (teacherData: { name: string }) => {
      const response = await apiRequest("POST", "/api/teachers", teacherData);
      return response.json() as Promise<Teacher>;
    },
    onSuccess: (teacher) => {
      localStorage.setItem("classfox_user", JSON.stringify({ user: teacher, type: "teacher" }));
      setLocation("/account-success");
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to create account",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast({
        title: "Error",
        description: "Please enter your full name",
        variant: "destructive",
      });
      return;
    }
    createTeacherMutation.mutate({ name: name.trim() });
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
      <div className="max-w-md w-full">
        <Card className="shadow-lg">
          <CardContent className="p-8">
            <div className="text-center mb-6">
              <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                <Presentation className="text-primary text-xl" size={24} />
              </div>
              <h2 className="text-2xl font-bold text-slate-800">Teacher Signup</h2>
              <p className="text-slate-600">Create your teacher account</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <Label htmlFor="teacher-name" className="block text-sm font-medium text-slate-700 mb-2">
                  Full Name
                </Label>
                <Input
                  type="text"
                  id="teacher-name"
                  placeholder="Enter your full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="focus:ring-2 focus:ring-primary focus:border-primary"
                  data-testid="input-teacher-name"
                />
              </div>

              <Button
                type="submit"
                className="w-full bg-primary text-white hover:bg-primary/90"
                disabled={createTeacherMutation.isPending}
                data-testid="button-create-teacher-account"
              >
                {createTeacherMutation.isPending ? "Creating Account..." : "Create Account"}
              </Button>
            </form>

            <div className="mt-6 text-center">
              <p className="text-sm text-slate-600">Already have an account?</p>
              <button
                className="text-primary font-medium hover:underline"
                onClick={() => setLocation("/login")}
                data-testid="link-teacher-login"
              >
                Login with Teacher ID
              </button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
