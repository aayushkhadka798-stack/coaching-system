import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Login from '../pages/auth/Login'
import Register from '../pages/auth/Register'
import AdminLogin from '../pages/auth/AdminLogin'
import Unauthorized from '../pages/auth/Unauthorized'
import Dashboard from '../pages/Dashboard'
import ProtectedRoute from './ProtectedRoute'
import PublicOnlyRoute from './PublicOnlyRoute'
import LandingPage from '../pages/landing/LandingPage'
import TeachersPage from '../pages/admin/teachers/TeachersPage'
import ResourceListPage from '../pages/admin/academics/ResourceListPage'
import StudentsPage from '../pages/admin/students/StudentsPage'
import EnrollmentsPage from '../pages/admin/enrollments/EnrollmentsPage'
import AdminFeesPage from '../pages/admin/fees/AdminFeesPage'
import AdminNoticesPage from '../pages/admin/notices/AdminNoticesPage'
import ProfilePage from '../pages/ProfilePage'
import ForgotPassword from '../pages/auth/ForgotPassword'
import FeesPage from '../pages/student/FeesPage'
import PaymentsPage from '../pages/admin/payments/PaymentsPage'
import { EsewaFailurePage, EsewaSuccessPage } from '../pages/student/EsewaResultPage'
import StudentBatchesPage from '../pages/student/StudentBatchesPage'
import StudentTimetablePage from '../pages/student/StudentTimetablePage'
import StudentAttendancePage from '../pages/student/StudentAttendancePage'
import StudentResultsPage from '../pages/student/StudentResultsPage'
import StudentNoticesPage from '../pages/student/StudentNoticesPage'
import TeacherBatchesPage from '../pages/teacher/TeacherBatchesPage'
import TeacherAttendancePage from '../pages/teacher/TeacherAttendancePage'
import TeacherExamsPage from '../pages/teacher/TeacherExamsPage'
import TeacherNoticesPage from '../pages/teacher/TeacherNoticesPage'

export default function AppRoutes() {
  return <BrowserRouter><Routes>
    <Route path="/" element={<LandingPage />} />
    <Route element={<PublicOnlyRoute />}><Route path="/login" element={<Login />} /><Route path="/register" element={<Register />} /><Route path="/forgot-password" element={<ForgotPassword />} /><Route path="/admin/login" element={<AdminLogin />} /></Route>
    <Route path="/unauthorized" element={<Unauthorized />} />
    <Route element={<ProtectedRoute allowedRoles={['admin', 'teacher', 'student']} />}><Route path="/admin/profile" element={<ProfilePage />} /><Route path="/teacher/profile" element={<ProfilePage />} /><Route path="/student/profile" element={<ProfilePage />} /></Route>
    <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
      <Route path="/admin/dashboard" element={<Dashboard role="admin" />} />
      <Route path="/admin/teachers" element={<TeachersPage />} />
      <Route path="/admin/students" element={<StudentsPage />} />
      <Route path="/admin/courses" element={<ResourceListPage type="courses" />} />
      <Route path="/admin/batches" element={<ResourceListPage type="batches" />} />
      <Route path="/admin/enrollments" element={<EnrollmentsPage />} />
      <Route path="/admin/fees" element={<AdminFeesPage />} />
      <Route path="/admin/payments" element={<PaymentsPage />} />
      <Route path="/admin/notices" element={<AdminNoticesPage />} />
    </Route>
    <Route element={<ProtectedRoute allowedRoles={['teacher']} />}>
      <Route path="/teacher/dashboard" element={<Dashboard role="teacher" />} />
      <Route path="/teacher/batches" element={<TeacherBatchesPage />} />
      <Route path="/teacher/attendance" element={<TeacherAttendancePage />} />
      <Route path="/teacher/exams" element={<TeacherExamsPage />} />
      <Route path="/teacher/notices" element={<TeacherNoticesPage />} />
    </Route>
    <Route element={<ProtectedRoute allowedRoles={['student']} />}>
      <Route path="/student/dashboard" element={<Dashboard role="student" />} />
      <Route path="/student/batches" element={<StudentBatchesPage />} />
      <Route path="/student/timetable" element={<StudentTimetablePage />} />
      <Route path="/student/attendance" element={<StudentAttendancePage />} />
      <Route path="/student/fees" element={<FeesPage />} />
      <Route path="/student/payments/esewa/success" element={<EsewaSuccessPage />} />
      <Route path="/student/payments/esewa/failure" element={<EsewaFailurePage />} />
      <Route path="/student/results" element={<StudentResultsPage />} />
      <Route path="/student/notices" element={<StudentNoticesPage />} />
      <Route path="/student/settings" element={<ProfilePage />} />
    </Route>
    <Route path="*" element={<Navigate to="/login" replace />} />
  </Routes></BrowserRouter>
}
