import { Hand, User, Circle } from "lucide-react";
import { useNavigate } from "react-router";

interface NavbarProps {
  isTracking?: boolean;
}

export function Navbar({ isTracking = false }: NavbarProps) {
  const navigate = useNavigate();

  return (
    <nav className="bg-white border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="flex items-center justify-center w-10 h-10 bg-blue-100 rounded-lg">
              <Hand className="w-5 h-5 text-blue-600" />
            </div>
            <span className="text-xl font-semibold text-gray-900">
              CURSORIX
            </span>
          </div>

          <div className="flex items-center space-x-6">
            <div className="flex items-center space-x-2">
              <Circle
                className={`w-3 h-3 ${
                  isTracking ? "fill-green-500 text-green-500" : "fill-gray-400 text-gray-400"
                }`}
              />
              <span className="text-sm text-gray-600">
                {isTracking ? "Tracking Active" : "Tracking Inactive"}
              </span>
            </div>

            <button
              onClick={() => navigate("/profile")}
              className="flex items-center justify-center w-10 h-10 bg-gray-100 rounded-full hover:bg-gray-200 transition-colors"
            >
              <User className="w-5 h-5 text-gray-600" />
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}
