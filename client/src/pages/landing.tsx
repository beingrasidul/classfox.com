import { useLocation } from "wouter";
import { GraduationCap, Presentation, University, ArrowRight } from "lucide-react";

export default function Landing() {
  const [, setLocation] = useLocation();

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
      <div className="max-w-md w-full">
        {/* ClassFox Logo/Header */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-primary rounded-2xl flex items-center justify-center mx-auto mb-4">
            <GraduationCap className="text-white text-2xl" size={32} />
          </div>
          <h1 className="text-4xl font-bold text-slate-800 mb-2">ClassFox</h1>
          <p className="text-slate-600">Connect teachers and students seamlessly</p>
        </div>

        {/* Role Selection Cards */}
        <div className="space-y-4">
          <div 
            className="bg-white rounded-xl p-6 border border-slate-200 hover:border-primary hover:shadow-lg transition-all cursor-pointer"
            onClick={() => setLocation("/teacher/signup")}
            data-testid="select-teacher-role"
          >
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                <Presentation className="text-primary text-xl" size={24} />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-slate-800">I'm a Teacher</h3>
                <p className="text-slate-600 text-sm">Create batches and manage students</p>
              </div>
              <ArrowRight className="text-slate-400" size={20} />
            </div>
          </div>

          <div 
            className="bg-white rounded-xl p-6 border border-slate-200 hover:border-secondary hover:shadow-lg transition-all cursor-pointer"
            onClick={() => setLocation("/student/signup")}
            data-testid="select-student-role"
          >
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-secondary/10 rounded-lg flex items-center justify-center">
                <University className="text-secondary text-xl" size={24} />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-slate-800">I'm a Student</h3>
                <p className="text-slate-600 text-sm">Join batches using batch codes</p>
              </div>
              <ArrowRight className="text-slate-400" size={20} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
