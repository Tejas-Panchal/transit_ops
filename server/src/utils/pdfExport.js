const PDFDocument = require('pdfkit');
const db = require('../config/database');

function generatePDF(type, res) {
  const doc = new PDFDocument({ margin: 50, size: 'A4' });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${type}-report.pdf"`);
  doc.pipe(res);

  const title = {
    'vehicle-roi': 'Vehicle ROI Report',
    'fuel-efficiency': 'Fuel Efficiency Report',
    'operational-costs': 'Operational Costs Report',
  }[type] || 'Report';

  doc.fontSize(20).font('Helvetica-Bold').text(`TransitOps — ${title}`, { align: 'center' });
  doc.moveDown(0.5);
  doc.fontSize(10).font('Helvetica').fillColor('#666666').text(`Generated: ${new Date().toLocaleDateString('en-IN')}`, { align: 'center' });
  doc.moveDown();

  if (type === 'vehicle-roi') {
    drawVehicleROI(doc);
  } else if (type === 'fuel-efficiency') {
    drawFuelEfficiency(doc);
  } else if (type === 'operational-costs') {
    drawOperationalCosts(doc);
  }

  doc.end();
}

function drawTable(doc, headers, rows, startY) {
  const colWidth = 480 / headers.length;
  let y = startY;

  // Header row
  doc.font('Helvetica-Bold').fontSize(8);
  headers.forEach((h, i) => {
    doc.text(h, 50 + i * colWidth, y, { width: colWidth, align: 'left' });
  });
  y += 18;
  doc.moveTo(50, y).lineTo(530, y).stroke();
  y += 6;

  // Data rows
  doc.font('Helvetica').fontSize(8);
  for (const row of rows) {
    if (y > 750) {
      doc.addPage();
      y = 50;
    }
    row.forEach((cell, i) => {
      doc.text(String(cell ?? ''), 50 + i * colWidth, y, { width: colWidth, align: 'left' });
    });
    y += 16;
  }

  return y;
}

function drawVehicleROI(doc) {
  const headers = ['Vehicle', 'Registration', 'Acquisition (₹)', 'Operational (₹)', 'Cost Ratio (%)', 'Trips'];
  const rows = db.prepare(`
    SELECT v.name, v.registration_number, v.acquisition_cost,
           COALESCE((SELECT SUM(f.total_cost) FROM fuel_logs f WHERE f.vehicle_id = v.id), 0)
           + COALESCE((SELECT SUM(m.cost) FROM maintenance_logs m WHERE m.vehicle_id = v.id), 0)
           + COALESCE((SELECT SUM(e.amount) FROM expenses e WHERE e.vehicle_id = v.id), 0),
           CASE WHEN v.acquisition_cost > 0
                THEN ROUND(
                  (COALESCE((SELECT SUM(f.total_cost) FROM fuel_logs f WHERE f.vehicle_id = v.id), 0)
                   + COALESCE((SELECT SUM(m.cost) FROM maintenance_logs m WHERE m.vehicle_id = v.id), 0)
                   + COALESCE((SELECT SUM(e.amount) FROM expenses e WHERE e.vehicle_id = v.id), 0))
                  / v.acquisition_cost * 100, 2)
                ELSE 0 END,
           COALESCE((SELECT COUNT(*) FROM trips t WHERE t.vehicle_id = v.id AND t.status = 'completed'), 0)
    FROM vehicles v
    ORDER BY v.acquisition_cost DESC
  `).all();

  drawTable(doc, headers, rows.map(r => [
    r.name, r.registration_number, r.acquisition_cost?.toLocaleString('en-IN'),
    r[Object.keys(r)[3]]?.toLocaleString('en-IN'), r[Object.keys(r)[4]], r[Object.keys(r)[5]]
  ]), doc.y);
}

function drawFuelEfficiency(doc) {
  const headers = ['Vehicle', 'Registration', 'Distance (km)', 'Fuel (L)', 'KM/L'];
  const rows = db.prepare(`
    SELECT v.name, v.registration_number,
           COALESCE(SUM(t.actual_distance), 0),
           COALESCE(SUM(t.fuel_consumed), 0),
           CASE WHEN COALESCE(SUM(t.fuel_consumed), 0) > 0
                THEN ROUND(SUM(t.actual_distance) / SUM(t.fuel_consumed), 2)
                ELSE 0 END
    FROM vehicles v
    LEFT JOIN trips t ON v.id = t.vehicle_id AND t.status = 'completed'
    GROUP BY v.id
    ORDER BY v.name
  `).all();

  drawTable(doc, headers, rows.map(r => [r.name, r.registration_number, r[Object.keys(r)[2]], r[Object.keys(r)[3]], r[Object.keys(r)[4]]]), doc.y);
}

function drawOperationalCosts(doc) {
  const headers = ['Vehicle', 'Registration', 'Fuel (₹)', 'Maintenance (₹)', 'Expenses (₹)', 'Total (₹)'];
  const rows = db.prepare(`
    SELECT name, registration_number, fuel_cost, maintenance_cost, expense_cost,
           (fuel_cost + maintenance_cost + expense_cost) as total_cost
    FROM (
      SELECT v.name, v.registration_number,
             COALESCE((SELECT SUM(f.total_cost) FROM fuel_logs f WHERE f.vehicle_id = v.id), 0) as fuel_cost,
             COALESCE((SELECT SUM(m.cost) FROM maintenance_logs m WHERE m.vehicle_id = v.id), 0) as maintenance_cost,
             COALESCE((SELECT SUM(e.amount) FROM expenses e WHERE e.vehicle_id = v.id), 0) as expense_cost
      FROM vehicles v
    )
    ORDER BY total_cost DESC
  `).all();

  drawTable(doc, headers, rows.map(r => {
    const keys = Object.keys(r);
    return [r.name, r.registration_number, r[keys[2]]?.toLocaleString('en-IN'), r[keys[3]]?.toLocaleString('en-IN'), r[keys[4]]?.toLocaleString('en-IN'), (r[keys[2]] + r[keys[3]] + r[keys[4]])?.toLocaleString('en-IN')];
  }), doc.y);
}

module.exports = { generatePDF };
