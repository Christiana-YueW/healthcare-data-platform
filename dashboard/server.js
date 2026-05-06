require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const { sql, poolPromise } = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Serve static frontend files from /public
app.use(express.static(path.join(__dirname, 'public')));

// -------------------- PATIENT CRUD --------------------

// GET all patients (with optional ?search= query)
app.get('/api/patients', async (req, res) => {
  const search = (req.query.search || '').trim();

  try {
    const pool = await poolPromise;
    const request = pool.request();

    let query = `
      SELECT 
        patient_id,
        first_name,
        last_name,
        dob,
        gender,
        emergency_contact_phone
      FROM Patient
    `;

    if (search) {
      query += `
        WHERE first_name LIKE @search
           OR last_name LIKE @search
           OR emergency_contact_phone LIKE @search
      `;
      request.input('search', sql.VarChar(100), `%${search}%`);
    }

    query += ' ORDER BY patient_id DESC;';

    const result = await request.query(query);
    res.json(result.recordset);
  } catch (err) {
    console.error('Error fetching patients:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET one patient by ID
app.get('/api/patients/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: 'Invalid patient id' });
  }

  try {
    const pool = await poolPromise;
    const result = await pool.request()
      .input('id', sql.Int, id)
      .query(`
        SELECT 
          patient_id,
          first_name,
          last_name,
          dob,
          gender,
          emergency_contact_phone
        FROM Patient
        WHERE patient_id = @id;
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    res.json(result.recordset[0]);
  } catch (err) {
    console.error('Error fetching patient:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// CREATE new patient
app.post('/api/patients', async (req, res) => {
  const { first_name, last_name, dob, gender, emergency_contact_phone } = req.body;

  if (!first_name || !last_name || !dob || !gender) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  try {
    const pool = await poolPromise;
    const request = pool.request();
    request.input('first_name', sql.VarChar(50), first_name);
    request.input('last_name', sql.VarChar(50), last_name);
    request.input('dob', sql.Date, dob);
    request.input('gender', sql.VarChar(20), gender);
    request.input('emergency_contact_phone', sql.VarChar(20), emergency_contact_phone || null);

    const result = await request.query(`
      INSERT INTO Patient (first_name, last_name, dob, gender, emergency_contact_phone)
      OUTPUT INSERTED.patient_id, INSERTED.first_name, INSERTED.last_name,
             INSERTED.dob, INSERTED.gender, INSERTED.emergency_contact_phone
      VALUES (@first_name, @last_name, @dob, @gender, @emergency_contact_phone);
    `);

    res.status(201).json(result.recordset[0]);
  } catch (err) {
    console.error('Error creating patient:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// UPDATE patient
app.put('/api/patients/:id', async (req, res) => {
  const id = Number(req.params.id);
  const { first_name, last_name, dob, gender, emergency_contact_phone } = req.body;

  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: 'Invalid patient id' });
  }
  if (!first_name || !last_name || !dob || !gender) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  try {
    const pool = await poolPromise;
    const request = pool.request();
    request.input('id', sql.Int, id);
    request.input('first_name', sql.VarChar(50), first_name);
    request.input('last_name', sql.VarChar(50), last_name);
    request.input('dob', sql.Date, dob);
    request.input('gender', sql.VarChar(20), gender);
    request.input('emergency_contact_phone', sql.VarChar(20), emergency_contact_phone || null);

    const result = await request.query(`
      UPDATE Patient
      SET first_name = @first_name,
          last_name = @last_name,
          dob = @dob,
          gender = @gender,
          emergency_contact_phone = @emergency_contact_phone
      OUTPUT INSERTED.patient_id, INSERTED.first_name, INSERTED.last_name,
             INSERTED.dob, INSERTED.gender, INSERTED.emergency_contact_phone
      WHERE patient_id = @id;
    `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    res.json(result.recordset[0]);
  } catch (err) {
    console.error('Error updating patient:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE patient
app.delete('/api/patients/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: 'Invalid patient id' });
  }

  try {
    const pool = await poolPromise;
    const result = await pool.request()
      .input('id', sql.Int, id)
      .query('DELETE FROM Patient WHERE patient_id = @id;');

    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    return res.json({ message: 'Patient deleted' });
  } catch (err) {
    // 547 = foreign key constraint in SQL Server
    if (err.number === 547) {
      return res.status(409).json({
        error:
          'Cannot delete this patient because there are related encounters/charges/claims. ' +
          'For demo, delete a test patient created from this GUI that has no related records.',
      });
    }

    console.error('Error deleting patient:', err);
    return res.status(500).json({ error: 'Server error' });
  }
});


// -------------------- BILLING DASHBOARD --------------------
// Uses your view VW_PatientBillingSummary

app.get('/api/dashboard/patient-billing', async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query(`
      SELECT TOP 50 *
      FROM VW_PatientBillingSummary
      ORDER BY Outstanding_Balance DESC;
    `);

    const rows = result.recordset;

    const totals = rows.reduce(
      (acc, r) => {
        acc.totalCharges += Number(r.Total_Charges || 0);
        acc.totalInsurancePaid += Number(r.Total_Insurance_Paid || 0);
        acc.totalPatientPaid += Number(r.Total_Patient_Paid || 0);
        acc.totalOutstanding += Number(r.Outstanding_Balance || 0);
        return acc;
      },
      { totalCharges: 0, totalInsurancePaid: 0, totalPatientPaid: 0, totalOutstanding: 0 }
    );

    res.json({ totals, rows });
  } catch (err) {
    console.error('Error loading dashboard data:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// -------------------- PAYMENTS via STORED PROCEDURE --------------------
// Calls SP_RecordPatientPayment

app.post('/api/payments/patient', async (req, res) => {
  const { patient_id, encounter_id, amount_paid, payment_method } = req.body;

  if (!patient_id || !encounter_id || !amount_paid || !payment_method) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  try {
    const pool = await poolPromise;
    const request = pool.request();

    request.input('patient_id', sql.Int, patient_id);
    request.input('encounter_id', sql.Int, encounter_id);
    request.input('amount_paid', sql.Decimal(10, 2), amount_paid);
    request.input('payment_method', sql.VarChar(50), payment_method);

    request.output('payment_id', sql.Int);
    request.output('patient_payment_id', sql.Int);
    request.output('charges_updated_count', sql.Int);
    request.output('success_flag', sql.Bit);

    const result = await request.execute('SP_RecordPatientPayment');

    const outputs = result.output;
    if (!outputs.success_flag) {
      return res.status(400).json({
        error: 'Stored procedure reported failure',
        details: outputs,
      });
    }

    res.json({
      message: 'Payment recorded via stored procedure',
      outputs,
    });
  } catch (err) {
    console.error('Error recording patient payment:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});
