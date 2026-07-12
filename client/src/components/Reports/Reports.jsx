import { useState, useEffect } from 'react'
import { Download, FileText } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, LineChart, Line } from 'recharts'
import client from '../../api/client'

function Reports() {
  const [fuelData, setFuelData] = useState([])
  const [costData, setCostData] = useState([])
  const [roiData, setRoiData] = useState([])
  const [utilizationData, setUtilizationData] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchReports = async () => {
      try {
        const [fuelRes, costRes, roiRes, utilRes] = await Promise.all([
          client.get('/reports/fuel-efficiency'),
          client.get('/reports/operational-costs'),
          client.get('/reports/vehicle-roi'),
          client.get('/reports/fleet-utilization'),
        ])
        setFuelData(fuelRes.data)
        setCostData(costRes.data)
        setRoiData(roiRes.data)
        setUtilizationData(utilRes.data)
      } catch (err) {
        console.error('Failed to fetch reports:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchReports()
  }, [])

  const handleExport = async (type) => {
    try {
      const res = await client.get(`/reports/export/csv?type=${type}`, { responseType: 'blob' })
      const url = window.URL.createObjectURL(new Blob([res.data]))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `${type}-report.csv`)
      document.body.appendChild(link)
      link.click()
      link.remove()
    } catch {
      alert('Failed to export report')
    }
  }

  const handleExportPDF = async (type) => {
    try {
      const res = await client.get(`/reports/export/pdf?type=${type}`, { responseType: 'blob' })
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `${type}-report.pdf`)
      document.body.appendChild(link)
      link.click()
      link.remove()
    } catch {
      alert('Failed to export PDF')
    }
  }

  if (loading) return <div className="loading">Loading...</div>

  return (
    <div className="page">
      <div className="page-header">
        <h1>Reports</h1>
        <div className="page-header-actions">
          <button className="btn btn-secondary" onClick={() => handleExport('fuel-efficiency')}>
            <Download size={16} /> Export Fuel CSV
          </button>
          <button className="btn btn-secondary" onClick={() => handleExportPDF('fuel-efficiency')}>
            <FileText size={16} /> Export Fuel PDF
          </button>
          <button className="btn btn-secondary" onClick={() => handleExport('operational-costs')}>
            <Download size={16} /> Export Costs CSV
          </button>
          <button className="btn btn-secondary" onClick={() => handleExportPDF('operational-costs')}>
            <FileText size={16} /> Export Costs PDF
          </button>
          <button className="btn btn-secondary" onClick={() => handleExport('vehicle-roi')}>
            <Download size={16} /> Export ROI CSV
          </button>
          <button className="btn btn-secondary" onClick={() => handleExportPDF('vehicle-roi')}>
            <FileText size={16} /> Export ROI PDF
          </button>
        </div>
      </div>

      <div className="charts-grid">
        <div className="chart-card">
          <h3>Fuel Efficiency by Vehicle (KM/L)</h3>
          {fuelData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={fuelData}>
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="km_per_liter" name="KM/L" fill="#000000" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="loading">No fuel data</div>
          )}
        </div>

        <div className="chart-card">
          <h3>Operational Costs by Vehicle</h3>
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
            <div className="loading">No cost data</div>
          )}
        </div>

        <div className="chart-card">
          <h3>Vehicle Cost vs Acquisition (ROI)</h3>
          {roiData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={roiData}>
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip formatter={(value) => `₹${value?.toLocaleString()}`} />
                <Legend />
                <Bar dataKey="acquisition_cost" name="Acquisition" fill="#6b7280" />
                <Bar dataKey="totalOperationalCost" name="Operational" fill="#000000" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="loading">No ROI data</div>
          )}
        </div>

        <div className="chart-card">
          <h3>Fleet Utilization Trend</h3>
          {utilizationData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={utilizationData}>
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Line type="monotone" dataKey="completed_trips" name="Completed Trips" stroke="#000000" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="loading">No utilization data</div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Reports
