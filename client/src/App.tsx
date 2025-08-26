import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Landing from "@/pages/landing";
import TeacherSignup from "@/pages/teacher-signup";
import StudentSignup from "@/pages/student-signup";
import Login from "@/pages/login";
import AccountSuccess from "@/pages/account-success";
import TeacherDashboard from "@/pages/teacher-dashboard";
import StudentDashboard from "@/pages/student-dashboard";
import TeacherDashboardEnhanced from "@/pages/teacher-dashboard-enhanced";
import StudentDashboardEnhanced from "@/pages/student-dashboard-enhanced";
import NotFound from "@/pages/not-found";
import ToastNotification from "@/components/toast-notification";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Landing} />
      <Route path="/teacher/signup" component={TeacherSignup} />
      <Route path="/student/signup" component={StudentSignup} />
      <Route path="/login" component={Login} />
      <Route path="/account-success" component={AccountSuccess} />
      <Route path="/teacher/dashboard" component={TeacherDashboardEnhanced} />
      <Route path="/student/dashboard" component={StudentDashboardEnhanced} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <ToastNotification />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
