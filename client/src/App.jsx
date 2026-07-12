import { Routes, Route } from 'react-router-dom'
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
    <Routes>
      {/* Public routes */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* Protected routes */}
      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route path="/dashboard" element={<Dashboard />} />

          {/* Vehicles */}
          <Route path="/vehicles" element={<VehicleList />} />
          <Route path="/vehicles/new" element={<VehicleForm />} />
          <Route path="/vehicles/:id" element={<VehicleForm />} />

          {/* Drivers */}
          <Route path="/drivers" element={<DriverList />} />
          <Route path="/drivers/new" element={<DriverForm />} />
          <Route path="/drivers/:id" element={<DriverForm />} />

          {/* Trips */}
          <Route path="/trips" element={<TripList />} />
          <Route path="/trips/new" element={<TripForm />} />
          <Route path="/trips/:id" element={<TripForm />} />

          {/* Maintenance */}
          <Route path="/maintenance" element={<MaintenanceList />} />
          <Route path="/maintenance/new" element={<MaintenanceForm />} />
          <Route path="/maintenance/:id" element={<MaintenanceForm />} />

          {/* Fuel Logs */}
          <Route path="/fuel-logs" element={<FuelLogList />} />
          <Route path="/fuel-logs/new" element={<FuelLogForm />} />
          <Route path="/fuel-logs/:id" element={<FuelLogForm />} />

          {/* Expenses */}
          <Route path="/expenses" element={<ExpenseList />} />
          <Route path="/expenses/new" element={<ExpenseForm />} />
          <Route path="/expenses/:id" element={<ExpenseForm />} />

          {/* Reports */}
          <Route path="/reports" element={<Reports />} />
        </Route>
      </Route>

      {/* Default redirect */}
      <Route path="*" element={<ProtectedRoute><Layout /></ProtectedRoute>} />
    </Routes>
  )
}

export default App
