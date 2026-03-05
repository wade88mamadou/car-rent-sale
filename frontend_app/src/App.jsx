import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import NavBar from './NavBar';
import ProtectedRoute from './ProtectedRoute';
import AdminRoute from './AdminRoute';

import Cars from './pages/Cars';
import CarDetail from './pages/CarDetail';
import Requests from './pages/Requests';
import Login from './pages/Login';
import Register from './pages/Register';
import AdminRequests from './pages/AdminRequests';
import AdminCars from './pages/AdminCars';

export default function App() {
  return (
    <BrowserRouter>
      <NavBar />
      <Routes>
        <Route path="/" element={<Navigate to="/cars" replace />} />

        <Route path="/cars" element={<Cars />} />
        <Route
          path="/cars/:id"
          element={
            <ProtectedRoute>
              <CarDetail />
            </ProtectedRoute>
          }
        />

        <Route
          path="/requests"
          element={
            <ProtectedRoute>
              <Requests />
            </ProtectedRoute>
          }
        />

        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route
          path="/admin/requests"
          element={
            <AdminRoute>
              <AdminRequests />
            </AdminRoute>
          }
        />
        <Route
          path="/admin/cars"
          element={
            <AdminRoute>
              <AdminCars />
            </AdminRoute>
          }
        />

        <Route path="*" element={<Navigate to="/cars" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
