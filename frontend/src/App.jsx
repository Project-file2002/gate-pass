import { Navigate, Route, Routes } from 'react-router-dom';
import PortalLayout from './components/layout/PortalLayout';
import PortalSelect from './components/layout/PortalSelect';
import StudentDashboard from './components/Student/StudentDashboard';
import WardenDashboard from './components/Warden/WardenDashboard';
import GuardDashboard from './components/Guard/GuardDashboard';
import ParentDashboard from './components/Parent/ParentDashboard';
import AdminDashboard from './components/Admin/AdminDashboard';

function App() {
  return (
    <Routes>
      <Route path="/" element={<PortalSelect />} />
      <Route element={<PortalLayout />}>
        <Route path="/student" element={<StudentDashboard />} />
        <Route path="/warden" element={<WardenDashboard />} />
        <Route path="/guard" element={<GuardDashboard />} />
        <Route path="/parent" element={<ParentDashboard />} />
        <Route path="/admin" element={<AdminDashboard />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
