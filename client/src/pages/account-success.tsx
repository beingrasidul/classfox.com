import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Check, Copy, AlertTriangle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function AccountSuccess() {
  const [, setLocation] = useLocation();
  const [userData, setUserData] = useState<any>(null);
  const { toast } = useToast();

  useEffect(() => {
    const stored = localStorage.getItem("classfox_user");
    if (stored) {
      setUserData(JSON.parse(stored));
    } else {
      setLocation("/");
    }
  }, [setLocation]);

  const copyToClipboard = () => {
    if (userData?.user?.id) {
      navigator.clipboard.writeText(userData.user.id);
      toast({
        title: "Copied!",
        description: "Your unique ID has been copied to clipboard",
      });
    }
  };

  const proceedToDashboard = () => {
    if (userData?.type === "teacher") {
      setLocation("/teacher/dashboard");
    } else {
      setLocation("/student/dashboard");
    }
  };

  if (!userData) {
    return null;
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
      <div className="max-w-md w-full">
        <Card className="shadow-lg">
          <CardContent className="p-8">
            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-secondary rounded-full flex items-center justify-center mx-auto mb-4">
                <Check className="text-white text-2xl" size={32} />
              </div>
              <h2 className="text-2xl font-bold text-slate-800">Account Created!</h2>
              <p className="text-slate-600">Your unique ID has been generated</p>
            </div>

            <div className="bg-slate-50 rounded-lg p-6 mb-6">
              <div className="text-center">
                <p className="text-sm font-medium text-slate-600 mb-2">Your Unique ID</p>
                <div className="flex items-center justify-center space-x-2">
                  <span 
                    className="text-2xl font-bold text-primary font-mono"
                    data-testid="text-generated-user-id"
                  >
                    {userData.user.id}
                  </span>
                  <button
                    className="p-2 text-slate-400 hover:text-slate-600 transition-colors"
                    onClick={copyToClipboard}
                    data-testid="button-copy-id"
                  >
                    <Copy size={20} />
                  </button>
                </div>
              </div>
            </div>

            <div className="bg-accent/10 border border-accent/20 rounded-lg p-4 mb-6">
              <div className="flex items-start space-x-3">
                <AlertTriangle className="text-accent mt-0.5" size={20} />
                <div>
                  <p className="font-medium text-accent text-sm">Important!</p>
                  <p className="text-sm text-slate-700">Save this ID safely. You'll need it to login to your account.</p>
                </div>
              </div>
            </div>

            <Button
              className="w-full bg-primary text-white hover:bg-primary/90"
              onClick={proceedToDashboard}
              data-testid="button-proceed-dashboard"
            >
              Continue to Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
