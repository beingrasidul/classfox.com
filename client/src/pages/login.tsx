import { useState } from "react";
import { useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Key, Info } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function Login() {
  const [, setLocation] = useLocation();
  const [userId, setUserId] = useState("");
  const { toast } = useToast();

  const loginMutation = useMutation({
    mutationFn: async (loginData: { userId: string }) => {
      const response = await apiRequest("POST", "/api/login", loginData);
      return response.json();
    },
    onSuccess: (data) => {
      localStorage.setItem("classfox_user", JSON.stringify(data));
      if (data.type === "teacher") {
        setLocation("/teacher/dashboard");
      } else {
        setLocation("/student/dashboard");
      }
    },
    onError: (error) => {
      toast({
        title: "Login Failed",
        description: error instanceof Error ? error.message : "Invalid user ID",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId.trim()) {
      toast({
        title: "Error",
        description: "Please enter your unique ID",
        variant: "destructive",
      });
      return;
    }
    loginMutation.mutate({ userId: userId.trim().toUpperCase() });
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
      <div className="max-w-md w-full">
        <Card className="shadow-lg">
          <CardContent className="p-8">
            <div className="text-center mb-6">
              <div className="w-12 h-12 bg-slate-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                <Key className="text-slate-600 text-xl" size={24} />
              </div>
              <h2 className="text-2xl font-bold text-slate-800">Welcome Back</h2>
              <p className="text-slate-600">Enter your unique ID to continue</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <Label htmlFor="user-id" className="block text-sm font-medium text-slate-700 mb-2">
                  Your Unique ID
                </Label>
                <Input
                  type="text"
                  id="user-id"
                  placeholder="Enter your Teacher ID or Student ID"
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  className="focus:ring-2 focus:ring-primary focus:border-primary font-mono tracking-wider"
                  data-testid="input-user-id"
                />
                <p className="text-xs text-slate-500 mt-2 flex items-center">
                  <Info className="mr-1" size={12} />
                  Your ID was provided when you created your account
                </p>
              </div>

              <Button
                type="submit"
                className="w-full bg-primary text-white hover:bg-primary/90"
                disabled={loginMutation.isPending}
                data-testid="button-login"
              >
                {loginMutation.isPending ? "Logging in..." : "Login"}
              </Button>
            </form>

            <div className="mt-6 text-center">
              <p className="text-sm text-slate-600">Don't have an account?</p>
              <button
                className="text-primary font-medium hover:underline"
                onClick={() => setLocation("/")}
                data-testid="link-signup"
              >
                Sign up here
              </button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
