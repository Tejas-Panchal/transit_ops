import { useState, useEffect } from 'react'
import { Truck, MapPin, Users, Activity, TrendingUp, AlertTriangle } from 'lucide-react'
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import client from '../../api/client'
import KPICard from './KPICard'
import Spinner from '../Common/Spinner'
import EmptyState from '../Common/EmptyState'

const COLORS = ['#000000', '#22c55e', '#f97316', '#6b7280', '#3b82f6']

function Dashboard() {
  const [data, setData] = useState(null)
  const [costData, setCostData] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const [dashRes, costRes] = await Promise.all([
          client.get('/reports/dashboard'),
          client.get('/reports/operational-costs'),
        ])
        setData(dashRes.data)
        setCostData(costRes.data)
      } catch (err) {
        console.error('Failed to fetch dashboard:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchDashboard()
  }, [])

  if (loading) return <Spinner message="Loading dashboard..." />
  if (!data) return <div className="loading">Failed to load dashboard</div>

  const costPieData = [
    { name: 'Fuel', value: data.totalFuelCost },
    { name: 'Maintenance', value: data.totalMaintenanceCost },
    { name: 'Expenses', value: data.totalExpenseCost },
  ].filter(d => d.value > 0)

  return (
    <div className="page">
      <div className="page-header">
        <h1>Dashboard</h1>
      </div>

      <div className="kpi-grid">
        <KPICard title="Total Vehicles" value={data.totalVehicles} icon={<Truck size={24} />} />
        <KPICard title="Active Trips" value={data.activeTrips} icon={<MapPin size={24} />} color="info" />
        <KPICard title="Available Vehicles" value={data.availableVehicles} icon={<Truck size={24} />} color="success" />
        <KPICard title="In Shop" value={data.inShopVehicles} icon={<AlertTriangle size={24} />} color="warning" />
        <KPICard title="Drivers On Duty" value={data.driversOnDuty} icon={<Users size={24} />} />
        <KPICard title="Fleet Utilization" value={`${data.fleetUtilization}%`} icon={<Activity size={24} />} color="success" />
        <KPICard title="Completed Trips" value={data.completedTrips} icon={<TrendingUp size={24} />} color="success" />
        <KPICard title="Operational Cost" value={`₹${data.operationalCosts?.toLocaleString()}`} icon={<TrendingUp size={24} />} color="warning" />
      </div>

      <div className="charts-grid">
        <div className="chart-card">
          <h3>Operational Cost Breakdown</h3>
          {costPieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={costPieData}
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  dataKey="value"
                  label={({ name, value }) => `${name}: ₹${value?.toLocaleString()}`}
                >
                  {costPieData.map((_, index) => (
                    <Cell key={index} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => `₹${value?.toLocaleString()}`} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <EmptyState title="No cost data available" />
          )}
        </div>

        <div className="chart-card">
          <h3>Cost by Vehicle</h3>
          {costData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={costData}>
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip formatter={(value) => `₹${value?.toLocaleString()}`} />
                <Legend />
                <Bar dataKey="fuel_cost" name="Fuel" fill="#000000" />
                <Bar dataKey="maintenance_cost" name="Maintenance" fill="#22c55e" />
                <Bar dataKey="expense_cost" name="Expenses" fill="#f97316" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <EmptyState title="No vehicle cost data" />
          )}
        </div>
      </div>
    </div>
  )
}

export default Dashboard
