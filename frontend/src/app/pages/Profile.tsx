import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { Navbar } from "../components/Navbar";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { User, Mail, Briefcase, LogOut, Loader2 } from "lucide-react";

const API_BASE_URL = "http://localhost:8000/api";

export function Profile() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [profileUser, setProfileUser] = useState<{ username: string; email: string } | null>(null);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/auth/me/`);
        const data = await response.json();
        if (data.authenticated && data.user) {
          setAuthenticated(true);
          setProfileUser(data.user);
        } else {
          setAuthenticated(false);
        }
      } catch (err) {
        console.error("Error loading profile:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, []);

  const handleLogout = async () => {
    try {
      await fetch(`${API_BASE_URL}/auth/logout/`, { method: "POST" });
    } catch (err) {
      console.error("Error logging out:", err);
    }
    navigate("/");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <main className="max-w-3xl mx-auto px-6 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-semibold text-gray-900 mb-2">Profile Details</h1>
          <p className="text-gray-600">Account details and active gesture preferences config.</p>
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
                <p className="text-sm text-gray-600 mb-1">Username</p>
                <p className="text-gray-900 font-medium">
                  {authenticated ? profileUser?.username : "Guest Account"}
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-4 pb-6 border-b border-gray-200">
              <div className="flex items-center justify-center w-10 h-10 bg-gray-100 rounded-lg flex-shrink-0 mt-1">
                <Mail className="w-5 h-5 text-gray-600" />
              </div>
              <div className="flex-1">
                <p className="text-sm text-gray-600 mb-1">Email</p>
                <p className="text-gray-900">
                  {authenticated ? profileUser?.email : "guest@cursorix.local"}
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-4 pb-6 border-b border-gray-200">
              <div className="flex items-center justify-center w-10 h-10 bg-gray-100 rounded-lg flex-shrink-0 mt-1">
                <Briefcase className="w-5 h-5 text-gray-600" />
              </div>
              <div className="flex-1">
                <p className="text-sm text-gray-600 mb-1">Project</p>
                <p className="text-gray-900">Hand Gesture Mouse Controller [CURSORIX]</p>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-gray-200">
            <Button
              onClick={handleLogout}
              variant="outline"
              className="w-full text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Logout / Discard Session
            </Button>
          </div>
        </Card>
      </main>
    </div>
  );
}
