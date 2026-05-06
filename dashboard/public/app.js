// public/app.js

const apiPatients = '/api/patients';
const apiDashboard = '/api/dashboard/patient-billing';
const apiPayment = '/api/payments/patient';

let billingChart = null;

let allPatients = [];
let currentPatientSearch = '';
let currentGenderFilter = 'all';
let currentPatientSort = 'id_desc';
let billingData = null;
let currentBillingMetric = 'outstanding';

document.addEventListener('DOMContentLoaded', () => {
  // ===== DOM ELEMENTS =====

  // Nav
  const navButtons = document.querySelectorAll('.nav-btn');
  const views = {
    patients: document.getElementById('view-patients'),
    billing: document.getElementById('view-billing'),
    about: document.getElementById('view-about'),
  };
  const topbarTitle = document.getElementById('topbar-title');
  const globalStatus = document.getElementById('global-status');

  // Patients
  const patientsTbody = document.getElementById('patients-tbody');
  const patientsEmpty = document.getElementById('patients-empty');
  const patientSearch = document.getElementById('patient-search');
  const refreshBtn = document.getElementById('refresh-btn');
  const newPatientBtn = document.getElementById('new-patient-btn');
  const patientGenderFilter = document.getElementById('patient-gender-filter');
  const patientSort = document.getElementById('patient-sort');
  const patientClearFilters = document.getElementById('patient-clear-filters');

  // Modal / patient form
  const modal = document.getElementById('patient-modal');
  const modalBackdrop = modal.querySelector('.modal-backdrop');
  const modalClose = document.getElementById('patient-modal-close');
  const patientForm = document.getElementById('patient-form');
  const patientModalTitle = document.getElementById('patient-modal-title');
  const patientIdInput = document.getElementById('patient-id');
  const firstNameInput = document.getElementById('first-name-input');
  const lastNameInput = document.getElementById('last-name-input');
  const dobInput = document.getElementById('dob-input');
  const genderInput = document.getElementById('gender-input');
  const ecPhoneInput = document.getElementById('ec-phone-input');
  const patientCancelBtn = document.getElementById('patient-cancel-btn');
  const patientFormStatus = document.getElementById('patient-form-status');

  // Billing
  const metricTotalCharges = document.getElementById('metric-total-charges-value');
  const metricTotalInsurance = document.getElementById('metric-total-insurance-value');
  const metricTotalPatient = document.getElementById('metric-total-patient-value');
  const metricTotalOutstanding = document.getElementById('metric-total-outstanding-value');
  const billingCanvas = document.getElementById('billing-chart');
  const billingMetricSelect = document.getElementById('billing-metric-select');

  // Payments
  const paymentForm = document.getElementById('payment-form');
  const payPatientId = document.getElementById('pay-patient-id');
  const payEncounterId = document.getElementById('pay-encounter-id');
  const payAmount = document.getElementById('pay-amount');
  const payMethod = document.getElementById('pay-method');
  const paymentStatus = document.getElementById('payment-status');

  // ===== UTILS =====

  function setGlobalStatus(msg, isError = false) {
    globalStatus.textContent = msg || 'Ready.';
    globalStatus.style.color = isError ? '#b91c1c' : '#111827';
  }

  function formatCurrency(value) {
    const num = Number(value || 0);
    return (
      '$' +
      num.toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })
    );
  }

  function formatDateISO(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return '';
    return d.toISOString().split('T')[0];
  }

  // ===== VIEW SWITCHING =====

  function setView(view) {
    Object.values(views).forEach((el) => el.classList.remove('active'));
    views[view].classList.add('active');

    navButtons.forEach((btn) =>
      btn.classList.toggle('active', btn.dataset.view === view),
    );

    topbarTitle.textContent =
      view === 'patients'
        ? 'Patients'
        : view === 'billing'
        ? 'Billing Dashboard'
        : 'About / Tech';

    if (view === 'patients') {
      refreshBtn.style.display = '';
      newPatientBtn.style.display = '';
      loadPatients();
    } else if (view === 'billing') {
      refreshBtn.style.display = '';
      newPatientBtn.style.display = 'none';
      loadBillingDashboard();
    } else {
      refreshBtn.style.display = 'none';
      newPatientBtn.style.display = 'none';
    }
  }

  navButtons.forEach((btn) => {
    btn.addEventListener('click', () => setView(btn.dataset.view));
  });

  // ===== PATIENTS =====

  async function loadPatients() {
    setGlobalStatus('Loading patients...');
    try {
      const res = await fetch(apiPatients);
      if (!res.ok) throw new Error('Failed to fetch patients');
      allPatients = await res.json();
      applyPatientFiltersAndRender();
      setGlobalStatus('');
    } catch (err) {
      console.error(err);
      setGlobalStatus('Error loading patients', true);
    }
  }

  function applyPatientFiltersAndRender() {
    let patients = [...allPatients];

    // search by id / name / phone
    const search = currentPatientSearch.toLowerCase();
    if (search) {
      patients = patients.filter((p) => {
        const idStr = String(p.patient_id || '');
        const name = `${p.first_name || ''} ${p.last_name || ''}`.toLowerCase();
        const phone = (p.emergency_contact_phone || '').toLowerCase();
        return (
          idStr.includes(search) || name.includes(search) || phone.includes(search)
        );
      });
    }

    // gender filter
    if (currentGenderFilter !== 'all') {
      patients = patients.filter((p) => p.gender === currentGenderFilter);
    }

    // sort
    patients.sort((a, b) => {
      switch (currentPatientSort) {
        case 'id_asc':
          return a.patient_id - b.patient_id;
        case 'id_desc':
          return b.patient_id - a.patient_id;
        case 'name_asc':
          return `${a.last_name} ${a.first_name}`.localeCompare(
            `${b.last_name} ${b.first_name}`,
          );
        case 'name_desc':
          return `${b.last_name} ${b.first_name}`.localeCompare(
            `${a.last_name} ${a.first_name}`,
          );
        default:
          return 0;
      }
    });

    renderPatients(patients);
  }

  function renderPatients(patients) {
    patientsTbody.innerHTML = '';
    patientsEmpty.style.display = patients.length === 0 ? 'block' : 'none';

    patients.forEach((p) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${p.patient_id}</td>
        <td>${p.first_name}</td>
        <td>${p.last_name}</td>
        <td>${formatDateISO(p.dob)}</td>
        <td>${p.gender}</td>
        <td>${p.emergency_contact_phone || ''}</td>
        <td>
          <button class="btn ghost btn-sm edit-btn" data-id="${p.patient_id}">Edit</button>
          <button class="btn btn-sm btn-danger delete-btn" data-id="${p.patient_id}">Del</button>
        </td>
      `;
      patientsTbody.appendChild(tr);
    });
  }

  // Modal open/close
  function openPatientModal(mode, patient) {
    patientFormStatus.textContent = '';
    if (mode === 'create') {
      patientModalTitle.textContent = 'New Patient';
      patientIdInput.value = '';
      patientForm.reset();
    } else {
      patientModalTitle.textContent = `Edit Patient #${patient.patient_id}`;
      patientIdInput.value = patient.patient_id;
      firstNameInput.value = patient.first_name || '';
      lastNameInput.value = patient.last_name || '';
      dobInput.value = formatDateISO(patient.dob);
      genderInput.value = patient.gender || '';
      ecPhoneInput.value = patient.emergency_contact_phone || '';
    }
    modal.classList.add('open');
  }

  function closePatientModal() {
    modal.classList.remove('open');
  }

  modalBackdrop.addEventListener('click', closePatientModal);
  modalClose.addEventListener('click', closePatientModal);
  patientCancelBtn.addEventListener('click', closePatientModal);

  newPatientBtn.addEventListener('click', () => {
    openPatientModal('create');
  });

  patientForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    patientFormStatus.textContent = '';

    const id = patientIdInput.value;
    const payload = {
      first_name: firstNameInput.value.trim(),
      last_name: lastNameInput.value.trim(),
      dob: dobInput.value,
      gender: genderInput.value,
      emergency_contact_phone: ecPhoneInput.value.trim() || null,
    };

    if (!payload.first_name || !payload.last_name || !payload.dob || !payload.gender) {
      patientFormStatus.textContent = 'Please fill in all required fields.';
      patientFormStatus.style.color = '#b91c1c';
      return;
    }

    try {
      const res = await fetch(id ? `${apiPatients}/${id}` : apiPatients, {
        method: id ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || 'Request failed');
      }

      await loadPatients();
      closePatientModal();
      setGlobalStatus(id ? 'Patient updated.' : 'Patient created.');
    } catch (err) {
      console.error(err);
      patientFormStatus.textContent = err.message;
      patientFormStatus.style.color = '#b91c1c';
    }
  });

  // table actions (edit + delete)
  patientsTbody.addEventListener('click', async (e) => {
    const editBtn = e.target.closest('.edit-btn');
    const deleteBtn = e.target.closest('.delete-btn');

    if (editBtn) {
      const id = editBtn.dataset.id;
      try {
        const res = await fetch(`${apiPatients}/${id}`);
        if (!res.ok) throw new Error('Failed to load patient');
        const patient = await res.json();
        openPatientModal('edit', patient);
      } catch (err) {
        console.error(err);
        setGlobalStatus('Error loading patient for edit', true);
      }
    }

    if (deleteBtn) {
      const id = deleteBtn.dataset.id;
      if (!window.confirm(`Delete patient #${id}?`)) return;
      try {
        const res = await fetch(`${apiPatients}/${id}`, { method: 'DELETE' });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(body.error || 'Delete failed');
        }
        await loadPatients();
        setGlobalStatus(body.message || 'Patient deleted.');
      } catch (err) {
        console.error(err);
        setGlobalStatus(err.message, true);
      }
    }
  });

  // Search + filters
  patientSearch.addEventListener('input', (e) => {
    currentPatientSearch = e.target.value.trim();
    applyPatientFiltersAndRender();
  });

  patientGenderFilter.addEventListener('change', (e) => {
    currentGenderFilter = e.target.value;
    applyPatientFiltersAndRender();
  });

  patientSort.addEventListener('change', (e) => {
    currentPatientSort = e.target.value;
    applyPatientFiltersAndRender();
  });

  patientClearFilters.addEventListener('click', () => {
    currentPatientSearch = '';
    currentGenderFilter = 'all';
    currentPatientSort = 'id_desc';

    patientSearch.value = '';
    patientGenderFilter.value = 'all';
    patientSort.value = 'id_desc';

    applyPatientFiltersAndRender();
  });

  // ===== BILLING DASHBOARD =====

  async function loadBillingDashboard() {
    setGlobalStatus('Loading billing dashboard...');
    try {
      const res = await fetch(apiDashboard);
      if (!res.ok) throw new Error('Failed to load billing dashboard');
      const data = await res.json();

      const { totals, rows } = data;
      billingData = rows;

      metricTotalCharges.textContent = formatCurrency(totals.totalCharges);
      metricTotalInsurance.textContent = formatCurrency(totals.totalInsurancePaid);
      metricTotalPatient.textContent = formatCurrency(totals.totalPatientPaid);
      metricTotalOutstanding.textContent = formatCurrency(totals.totalOutstanding);

      renderBillingChart();
      setGlobalStatus('');
    } catch (err) {
      console.error(err);
      setGlobalStatus('Error loading billing dashboard', true);
    }
  }

  function getMetricConfig() {
    switch (currentBillingMetric) {
      case 'charges':
        return { field: 'Total_Charges', label: 'Total Charges' };
      case 'patientPaid':
        return { field: 'Total_Patient_Paid', label: 'Patient Paid' };
      case 'insurancePaid':
        return { field: 'Total_Insurance_Paid', label: 'Insurance Paid' };
      case 'outstanding':
      default:
        return { field: 'Outstanding_Balance', label: 'Outstanding Balance' };
    }
  }

  function renderBillingChart() {
    if (!billingData) return;

    const { field, label } = getMetricConfig();

    const sorted = [...billingData].sort(
      (a, b) => Number(b[field] || 0) - Number(a[field] || 0),
    );
    const topRows = sorted.slice(0, 10);

    const labels = topRows.map((r) => `P${r.patient_id}`);
    const values = topRows.map((r) => Number(r[field] || 0));

    if (billingChart) {
      billingChart.destroy();
    }

    billingChart = new Chart(billingCanvas.getContext('2d'), {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label,
            data: values,
          },
        ],
      },
      options: {
        responsive: true,
        plugins: {
          legend: {
            labels: { color: '#4b5563' },
          },
        },
        scales: {
          x: {
            ticks: { color: '#4b5563' },
            grid: { color: '#e5e7eb' },
          },
          y: {
            ticks: {
              color: '#4b5563',
              callback: (value) => '$' + value,
            },
            grid: { color: '#e5e7eb' },
          },
        },
      },
    });
  }

  billingMetricSelect.addEventListener('change', (e) => {
    currentBillingMetric = e.target.value;
    renderBillingChart();
  });

  // ===== PAYMENTS =====

  paymentForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    paymentStatus.textContent = '';

    const payload = {
      patient_id: Number(payPatientId.value),
      encounter_id: Number(payEncounterId.value),
      amount_paid: Number(payAmount.value),
      payment_method: payMethod.value,
    };

    if (
      !payload.patient_id ||
      !payload.encounter_id ||
      !payload.amount_paid ||
      !payload.payment_method
    ) {
      paymentStatus.textContent = 'Please fill in all fields.';
      paymentStatus.style.color = '#b91c1c';
      return;
    }

    try {
      const res = await fetch(apiPayment, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg =
          body && body.error
            ? body.error
            : 'Payment failed. Please check patient & encounter IDs.';
        throw new Error(msg);
      }

      paymentStatus.textContent = 'Payment recorded successfully.';
      paymentStatus.style.color = '#166534'; // dark green

      // clear form
      payPatientId.value = '';
      payEncounterId.value = '';
      payAmount.value = '';
      payMethod.value = '';

      loadBillingDashboard();
    } catch (err) {
      console.error(err);
      paymentStatus.textContent =
        err.message || 'Server error while recording payment.';
      paymentStatus.style.color = '#b91c1c'; // dark red
    }
  });

  // ===== GLOBAL REFRESH =====

  refreshBtn.addEventListener('click', () => {
    if (views.patients.classList.contains('active')) {
      loadPatients();
    } else if (views.billing.classList.contains('active')) {
      loadBillingDashboard();
    }
  });

  // Initial view
  setView('patients');
});
