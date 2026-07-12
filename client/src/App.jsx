import { Routes, Route } from 'react-router-dom'
import ErrorBoundary from './components/Common/ErrorBoundary'
import ProtectedRoute from './components/Common/ProtectedRoute'
import Layout from './components/Layout/Layout'
import LoginPage from './components/Auth/LoginPage'
import RegisterPage from './components/Auth/RegisterPage'
import Dashboard from './components/Dashboard/Dashboard'
import VehicleList from './components/Vehicles/VehicleList'
import VehicleForm from './components/Vehicles/VehicleForm'
import DriverList from './components/Drivers/DriverList'
import DriverForm from './components/Drivers/DriverForm'
import TripList from './components/Trips/TripList'
import TripForm from './components/Trips/TripForm'
import MaintenanceList from './components/Maintenance/MaintenanceList'
import MaintenanceForm from './components/Maintenance/MaintenanceForm'
import FuelLogList from './components/FuelExpenses/FuelLogList'
import FuelLogForm from './components/FuelExpenses/FuelLogForm'
import ExpenseList from './components/FuelExpenses/ExpenseList'
import ExpenseForm from './components/FuelExpenses/ExpenseForm'
import Reports from './components/Reports/Reports'

function App() {
  return (
    <ErrorBoundary>
    <Routes>
      {/* Public routes */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* Protected routes */}
      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route path="/dashboard" element={
            <ProtectedRoute allowedRoles={['admin', 'fleet_manager', 'financial_analyst']}>
              <Dashboard />
            </ProtectedRoute>
          } />

          {/* Vehicles — admin, fleet_manager */}
          <Route path="/vehicles" element={
            <ProtectedRoute allowedRoles={['admin', 'fleet_manager']}>
              <VehicleList />
            </ProtectedRoute>
          } />
          <Route path="/vehicles/new" element={
            <ProtectedRoute allowedRoles={['admin', 'fleet_manager']}>
              <VehicleForm />
            </ProtectedRoute>
          } />
          <Route path="/vehicles/:id" element={
            <ProtectedRoute allowedRoles={['admin', 'fleet_manager']}>
              <VehicleForm />
            </ProtectedRoute>
          } />

          {/* Drivers — admin, fleet_manager, safety_officer */}
          <Route path="/drivers" element={
            <ProtectedRoute allowedRoles={['admin', 'fleet_manager', 'safety_officer']}>
              <DriverList />
            </ProtectedRoute>
          } />
          <Route path="/drivers/new" element={
            <ProtectedRoute allowedRoles={['admin', 'fleet_manager', 'safety_officer']}>
              <DriverForm />
            </ProtectedRoute>
          } />
          <Route path="/drivers/:id" element={
            <ProtectedRoute allowedRoles={['admin', 'fleet_manager', 'safety_officer']}>
              <DriverForm />
            </ProtectedRoute>
          } />

          {/* Trips — all authenticated */}
          <Route path="/trips" element={<TripList />} />
          <Route path="/trips/new" element={<TripForm />} />
          <Route path="/trips/:id" element={<TripForm />} />

          {/* Maintenance — admin, fleet_manager */}
          <Route path="/maintenance" element={
            <ProtectedRoute allowedRoles={['admin', 'fleet_manager']}>
              <MaintenanceList />
            </ProtectedRoute>
          } />
          <Route path="/maintenance/new" element={
            <ProtectedRoute allowedRoles={['admin', 'fleet_manager']}>
              <MaintenanceForm />
            </ProtectedRoute>
          } />
          <Route path="/maintenance/:id" element={
            <ProtectedRoute allowedRoles={['admin', 'fleet_manager']}>
              <MaintenanceForm />
            </ProtectedRoute>
          } />

          {/* Fuel Logs — admin, financial_analyst */}
          <Route path="/fuel-logs" element={
            <ProtectedRoute allowedRoles={['admin', 'financial_analyst']}>
              <FuelLogList />
            </ProtectedRoute>
          } />
          <Route path="/fuel-logs/new" element={
            <ProtectedRoute allowedRoles={['admin', 'financial_analyst']}>
              <FuelLogForm />
            </ProtectedRoute>
          } />
          <Route path="/fuel-logs/:id" element={
            <ProtectedRoute allowedRoles={['admin', 'financial_analyst']}>
              <FuelLogForm />
            </ProtectedRoute>
          } />

          {/* Expenses — admin, financial_analyst */}
          <Route path="/expenses" element={
            <ProtectedRoute allowedRoles={['admin', 'financial_analyst']}>
              <ExpenseList />
            </ProtectedRoute>
          } />
          <Route path="/expenses/new" element={
            <ProtectedRoute allowedRoles={['admin', 'financial_analyst']}>
              <ExpenseForm />
            </ProtectedRoute>
          } />
          <Route path="/expenses/:id" element={
            <ProtectedRoute allowedRoles={['admin', 'financial_analyst']}>
              <ExpenseForm />
            </ProtectedRoute>
          } />

          {/* Reports — admin, financial_analyst */}
          <Route path="/reports" element={
            <ProtectedRoute allowedRoles={['admin', 'financial_analyst']}>
              <Reports />
            </ProtectedRoute>
          } />
        </Route>
      </Route>

      {/* Default redirect */}
      <Route path="*" element={<ProtectedRoute><Layout /></ProtectedRoute>} />
    </Routes>
    </ErrorBoundary>
  )
}

export default App
