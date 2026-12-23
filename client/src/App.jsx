
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes
} from 'react-router-dom';

import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import WardenProtectedRoute from './components/WardenProtectedRoute';

import StudentLayout from './components/StudentLayout';

import LandingPage from './pages/LandingPage';
import Onboarding from './pages/Onboarding';
import StudentDashboard from './pages/StudentDashboard';
import StudentLogin from './pages/StudentLogin';
import ApplyOutpass from './pages/ApplyOutpass';
import MyPasses from './pages/MyPasses';

import WardenLogin from './pages/WardenLogin';
import WardenDashboard from './pages/WardenDashboard';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>

          {/* Landing Page */}
          <Route
            path="/"
            element={<LandingPage />}
          />

          {/* Student Login */}
          <Route
            path="/login"
            element={<StudentLogin />}
          />

          {/* Warden Login */}
          <Route
            path="/warden/login"
            element={<WardenLogin />}
          />

          {/* Protected Warden Dashboard */}
          <Route element={<WardenProtectedRoute />}>
            <Route
              path="/warden/dashboard"
              element={<WardenDashboard />}
            />
          </Route>

          {/* Student Onboarding */}
          <Route
            path="/onboarding"
            element={<Onboarding />}
          />

          {/* Student Dashboard */}
          <Route
            path="/student"
            element={
              <ProtectedRoute>
                <StudentLayout>
                  <StudentDashboard />
                </StudentLayout>
              </ProtectedRoute>
            }
          />

          {/* Student Profile */}
          <Route
            path="/student/profile"
            element={
              <ProtectedRoute>
                <StudentLayout>
                  <StudentDashboard view="profile" />
                </StudentLayout>
              </ProtectedRoute>
            }
          />

          {/* Apply Outpass */}
          <Route
            path="/student/apply"
            element={
              <ProtectedRoute>
                <StudentLayout>
                  <ApplyOutpass />
                </StudentLayout>
              </ProtectedRoute>
            }
          />

          {/* My Passes */}
          <Route
            path="/student/passes"
            element={
              <ProtectedRoute>
                <StudentLayout>
                  <MyPasses />
                </StudentLayout>
              </ProtectedRoute>
            }
          />

          {/* Unknown Routes */}
          <Route
            path="*"
            element={<Navigate to="/" replace />}
          />

        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
