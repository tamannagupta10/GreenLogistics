import { Routes, Route } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import Sidebar from "./components/Sidebar.jsx";

import Landing from "./pages/Landing.jsx";
import Login from "./pages/Login.jsx";
import Signup from "./pages/Signup.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import NewDelivery from "./pages/NewDelivery.jsx";
import RouteMap from "./pages/RouteMap.jsx";
import CarbonCalculator from "./pages/CarbonCalculator.jsx";
import AIAssistantChat from "./pages/AIAssistantChat.jsx";
import Reports from "./pages/Reports.jsx";
import Profile from "./pages/Profile.jsx";

function AppShell({ children }) {
  return (
    <div className="flex">
      <Sidebar />
      <main className="flex-1 min-h-screen px-6 md:px-10 py-8">
        {children}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />

      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <AppShell>
              <Dashboard />
            </AppShell>
          </ProtectedRoute>
        }
      />
      <Route
        path="/delivery/new"
        element={
          <ProtectedRoute>
            <AppShell>
              <NewDelivery />
            </AppShell>
          </ProtectedRoute>
        }
      />
      <Route
        path="/route-map"
        element={
          <ProtectedRoute>
            <AppShell>
              <RouteMap />
            </AppShell>
          </ProtectedRoute>
        }
      />
      <Route
        path="/carbon-calculator"
        element={
          <ProtectedRoute>
            <AppShell>
              <CarbonCalculator />
            </AppShell>
          </ProtectedRoute>
        }
      />
      <Route
        path="/ai-assistant"
        element={
          <ProtectedRoute>
            <AppShell>
              <AIAssistantChat />
            </AppShell>
          </ProtectedRoute>
        }
      />
      <Route
        path="/reports"
        element={
          <ProtectedRoute>
            <AppShell>
              <Reports />
            </AppShell>
          </ProtectedRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <AppShell>
              <Profile />
            </AppShell>
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}
