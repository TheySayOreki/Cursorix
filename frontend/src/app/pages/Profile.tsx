import { useNavigate } from "react-router";
import { Navbar } from "../components/Navbar";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { User, Mail, Briefcase, LogOut } from "lucide-react";

export function Profile() {
  const navigate = useNavigate();

  const handleLogout = () => {
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <main className="max-w-3xl mx-auto px-6 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-semibold text-gray-900 mb-2">Profile</h1>
          <p className="text-gray-600">Account configuration and project overview.</p>
        </div>

        <Card className="p-8">
          <div className="flex items-center justify-center mb-8">
            <div className="flex items-center justify-center w-24 h-24 bg-blue-100 rounded-full">
              <User className="w-12 h-12 text-blue-600" />
            </div>
          </div>

          <div className="space-y-6">
            <div className="flex items-start space-x-4 pb-6 border-b border-gray-200">
              <div className="flex items-center justify-center w-10 h-10 bg-gray-100 rounded-lg flex-shrink-0 mt-1">
                <User className="w-5 h-5 text-gray-600" />
              </div>
              <div className="flex-1">
                <p className="text-sm text-gray-600 mb-1">Name</p>
                <p className="text-gray-900">Jayesh Dangale</p>
              </div>
            </div>

            <div className="flex items-start space-x-4 pb-6 border-b border-gray-200">
              <div className="flex items-center justify-center w-10 h-10 bg-gray-100 rounded-lg flex-shrink-0 mt-1">
                <Mail className="w-5 h-5 text-gray-600" />
              </div>
              <div className="flex-1">
                <p className="text-sm text-gray-600 mb-1">Email</p>
                <p className="text-gray-900">jayeshdangale@gmail.com</p>
              </div>
            </div>

            <div className="flex items-start space-x-4 pb-6 border-b border-gray-200">
              <div className="flex items-center justify-center w-10 h-10 bg-gray-100 rounded-lg flex-shrink-0 mt-1">
                <Briefcase className="w-5 h-5 text-gray-600" />
              </div>
              <div className="flex-1">
                <p className="text-sm text-gray-600 mb-1">Project</p>
                <p className="text-gray-900">Mouse Control By Hand Gesture [CURSORIX]</p>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-gray-200">
            <Button
              onClick={handleLogout}
              variant="outline"
              className="w-full"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </Card>
      </main>
    </div>
  );
}
