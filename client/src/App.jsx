import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import StudentLayout from './components/StudentLayout';
import LandingPage from './pages/LandingPage';
import Onboarding from './pages/Onboarding';
import StudentDashboard from './pages/StudentDashboard';
import StudentLogin from './pages/StudentLogin';
import ApplyOutpass from './pages/ApplyOutpass';
import MyPasses from './pages/MyPasses';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<StudentLogin />} />
          <Route path="/onboarding" element={<Onboarding />} />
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
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
