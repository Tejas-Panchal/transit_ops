const PDFDocument = require('pdfkit');
const reportQueries = require('../services/reportQueries');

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

  doc.font('Helvetica-Bold').fontSize(8);
  headers.forEach((h, i) => {
    doc.text(h, 50 + i * colWidth, y, { width: colWidth, align: 'left' });
  });
  y += 18;
  doc.moveTo(50, y).lineTo(530, y).stroke();
  y += 6;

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
  const rows = reportQueries.vehicleROIPDF();
  drawTable(doc, headers, rows.map(r => [
    r.name, r.registration_number, r.acquisition_cost?.toLocaleString('en-IN'),
    r[Object.keys(r)[3]]?.toLocaleString('en-IN'), r[Object.keys(r)[4]], r[Object.keys(r)[5]]
  ]), doc.y);
}

function drawFuelEfficiency(doc) {
  const headers = ['Vehicle', 'Registration', 'Distance (km)', 'Fuel (L)', 'KM/L'];
  const rows = reportQueries.fuelEfficiencyCSV();
  drawTable(doc, headers, rows.map(r => [r.name, r.registration_number, r[Object.keys(r)[2]], r[Object.keys(r)[3]], r[Object.keys(r)[4]]]), doc.y);
}

function drawOperationalCosts(doc) {
  const headers = ['Vehicle', 'Registration', 'Fuel (₹)', 'Maintenance (₹)', 'Expenses (₹)', 'Total (₹)'];
  const rows = reportQueries.operationalCosts();
  drawTable(doc, headers, rows.map(r => [
    r.name, r.registration_number, r.fuel_cost?.toLocaleString('en-IN'),
    r.maintenance_cost?.toLocaleString('en-IN'), r.expense_cost?.toLocaleString('en-IN'),
    (r.fuel_cost + r.maintenance_cost + r.expense_cost)?.toLocaleString('en-IN')
  ]), doc.y);
}

module.exports = { generatePDF };
