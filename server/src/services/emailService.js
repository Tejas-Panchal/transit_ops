const nodemailer = require('nodemailer');
const db = require('../config/database');

let transporter = null;

async function getTransporter() {
  if (transporter) return transporter;

  // Use ethereal.email for testing — no real emails sent
  const testAccount = await nodemailer.createTestAccount();
  transporter = nodemailer.createTransport({
    host: 'smtp.ethereal.email',
    port: 587,
    secure: false,
    auth: { user: testAccount.user, pass: testAccount.pass },
  });
  return transporter;
}

async function sendLicenseReminders() {
  const transport = await getTransporter();

  const drivers = db.prepare(`
    SELECT * FROM drivers
    WHERE license_expiry_date BETWEEN date('now') AND date('now', '+30 days')
  `).all();

  if (drivers.length === 0) {
    return { sent: 0, urls: [] };
  }

  const urls = [];
  for (const driver of drivers) {
    const daysLeft = Math.ceil(
      (new Date(driver.license_expiry_date) - new Date()) / (1000 * 60 * 60 * 24)
    );

    const info = await transport.sendMail({
      from: '"TransitOps" <noreply@transitops.com>',
      to: 'admin@transitops.com',
      subject: `License Expiring in ${daysLeft} Days — ${driver.name}`,
      text: `Driver ${driver.name} (License: ${driver.license_number}, Category: ${driver.license_category}) has a license expiring on ${driver.license_expiry_date}. Please renew before expiry.`,
      html: `
        <h3>License Expiry Reminder</h3>
        <p>Driver <strong>${driver.name}</strong> has a license expiring in <strong>${daysLeft} days</strong>.</p>
        <ul>
          <li>License Number: ${driver.license_number}</li>
          <li>Category: ${driver.license_category}</li>
          <li>Expiry Date: ${driver.license_expiry_date}</li>
        </ul>
        <p>Please arrange renewal before the expiry date.</p>
      `,
    });

    const url = nodemailer.getTestMessageUrl(info);
    urls.push({ driver: driver.name, url });
  }

  return { sent: drivers.length, urls };
}

module.exports = { sendLicenseReminders };
