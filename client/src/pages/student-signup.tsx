import { useState } from "react";
import { useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { GraduationCap } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Student } from "@shared/schema";

export default function StudentSignup() {
  const [, setLocation] = useLocation();
  const [formData, setFormData] = useState({
    name: "",
    age: "",
    class: "",
    school: "",
  });
  const { toast } = useToast();

  const createStudentMutation = useMutation({
    mutationFn: async (studentData: { name: string; age: number; class: string; school: string }) => {
      const response = await apiRequest("POST", "/api/students", studentData);
      return response.json() as Promise<Student>;
    },
    onSuccess: (student) => {
      localStorage.setItem("classfox_user", JSON.stringify({ user: student, type: "student" }));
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

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name.trim()) {
      toast({
        title: "Error",
        description: "Please enter your full name",
        variant: "destructive",
      });
      return;
    }

    const age = parseInt(formData.age);
    if (!age || age < 5 || age > 25) {
      toast({
        title: "Error",
        description: "Please enter a valid age between 5 and 25",
        variant: "destructive",
      });
      return;
    }

    if (!formData.class.trim()) {
      toast({
        title: "Error",
        description: "Please enter your class",
        variant: "destructive",
      });
      return;
    }

    if (!formData.school.trim()) {
      toast({
        title: "Error",
        description: "Please enter your school name",
        variant: "destructive",
      });
      return;
    }

    createStudentMutation.mutate({
      name: formData.name.trim(),
      age,
      class: formData.class.trim(),
      school: formData.school.trim(),
    });
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
      <div className="max-w-md w-full">
        <Card className="shadow-lg">
          <CardContent className="p-8">
            <div className="text-center mb-6">
              <div className="w-12 h-12 bg-secondary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                <GraduationCap className="text-secondary text-xl" size={24} />
              </div>
              <h2 className="text-2xl font-bold text-slate-800">Student Signup</h2>
              <p className="text-slate-600">Create your student account</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="student-name" className="block text-sm font-medium text-slate-700 mb-2">
                  Full Name
                </Label>
                <Input
                  type="text"
                  id="student-name"
                  placeholder="Enter your full name"
                  value={formData.name}
                  onChange={(e) => handleInputChange("name", e.target.value)}
                  className="focus:ring-2 focus:ring-secondary focus:border-secondary"
                  data-testid="input-student-name"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="student-age" className="block text-sm font-medium text-slate-700 mb-2">
                    Age
                  </Label>
                  <Input
                    type="number"
                    id="student-age"
                    placeholder="Age"
                    value={formData.age}
                    onChange={(e) => handleInputChange("age", e.target.value)}
                    className="focus:ring-2 focus:ring-secondary focus:border-secondary"
                    data-testid="input-student-age"
                  />
                </div>
                <div>
                  <Label htmlFor="student-class" className="block text-sm font-medium text-slate-700 mb-2">
                    Class
                  </Label>
                  <Input
                    type="text"
                    id="student-class"
                    placeholder="10th, 12th, etc."
                    value={formData.class}
                    onChange={(e) => handleInputChange("class", e.target.value)}
                    className="focus:ring-2 focus:ring-secondary focus:border-secondary"
                    data-testid="input-student-class"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="student-school" className="block text-sm font-medium text-slate-700 mb-2">
                  School Name
                </Label>
                <Input
                  type="text"
                  id="student-school"
                  placeholder="Enter your school name"
                  value={formData.school}
                  onChange={(e) => handleInputChange("school", e.target.value)}
                  className="focus:ring-2 focus:ring-secondary focus:border-secondary"
                  data-testid="input-student-school"
                />
              </div>

              <Button
                type="submit"
                className="w-full bg-secondary text-white hover:bg-secondary/90"
                disabled={createStudentMutation.isPending}
                data-testid="button-create-student-account"
              >
                {createStudentMutation.isPending ? "Creating Account..." : "Create Account"}
              </Button>
            </form>

            <div className="mt-6 text-center">
              <p className="text-sm text-slate-600">Already have an account?</p>
              <button
                className="text-secondary font-medium hover:underline"
                onClick={() => setLocation("/login")}
                data-testid="link-student-login"
              >
                Login with Student ID
              </button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
