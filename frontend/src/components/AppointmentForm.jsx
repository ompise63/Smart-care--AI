import React, { useMemo, useState } from 'react';
import { CalendarCheck, CheckCircle2, Info, Loader2 } from 'lucide-react';
import { api } from '../services/api';

const TIME_SLOTS = [
  '09:00 AM - 10:00 AM',
  '10:00 AM - 11:00 AM',
  '11:00 AM - 12:00 PM',
  '02:00 PM - 03:00 PM',
  '03:00 PM - 04:00 PM',
  '04:00 PM - 05:00 PM',
];

export default function AppointmentForm({ t, departments, doctors, preselectedDepartment }) {
  const [form, setForm] = useState({
    patient_name: '',
    mobile_number: '',
    email: '',
    department_name: preselectedDepartment || '',
    doctor_name: '',
    preferred_date: '',
    preferred_time: TIME_SLOTS[0],
    reason_for_visit: '',
    consent_given: false,
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState(null);

  React.useEffect(() => {
    if (preselectedDepartment) {
      setForm((prev) => ({ ...prev, department_name: preselectedDepartment, doctor_name: '' }));
    }
  }, [preselectedDepartment]);

  const filteredDoctors = useMemo(() => {
    if (!form.department_name) return doctors;
    return doctors.filter((d) => d.department_name === form.department_name);
  }, [doctors, form.department_name]);

  const todayStr = new Date().toISOString().split('T')[0];

  const handleChange = (field, value) => {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      if (field === 'department_name') {
        next.doctor_name = '';
      }
      return next;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setConfirmation(null);

    if (!form.consent_given) {
      setError('Please provide consent so hospital staff can contact you regarding this request.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.createAppointmentRequest({
        ...form,
        email: form.email.trim() || null,
        doctor_name: form.doctor_name || null,
      });
      setConfirmation(res);
      setForm({
        patient_name: '',
        mobile_number: '',
        email: '',
        department_name: '',
        doctor_name: '',
        preferred_date: '',
        preferred_time: TIME_SLOTS[0],
        reason_for_visit: '',
        consent_given: false,
      });
    } catch (err) {
      setError(err.message || 'Could not submit appointment request. Please check your inputs.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="appointment-card">
      <div className="notice-banner info">
        <Info size={18} />
        <span>{t.apptNotice}</span>
      </div>

      {confirmation && (
        <div className="confirmation-box" role="status">
          <div className="confirmation-head">
            <CheckCircle2 size={24} />
            <div>
              <h4>Appointment Request Received</h4>
              <p>
                Request ID: <strong>{confirmation.request_id}</strong> • Status:{' '}
                <span className="status-pill pending">{confirmation.status}</span>
              </p>
            </div>
          </div>
          <p>{confirmation.message}</p>
          <p className="confirmation-meta">
            Department: <strong>{confirmation.department_name}</strong>
            {confirmation.doctor_name ? ` • Preferred Doctor: ${confirmation.doctor_name}` : ''} •{' '}
            {confirmation.preferred_date} ({confirmation.preferred_time})
          </p>
          <small>{confirmation.disclaimer}</small>
        </div>
      )}

      {error && <div className="inline-alert error">{error}</div>}

      <form className="appointment-form" onSubmit={handleSubmit}>
        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="patient_name">Patient Full Name *</label>
            <input
              id="patient_name"
              type="text"
              required
              minLength={2}
              value={form.patient_name}
              onChange={(e) => handleChange('patient_name', e.target.value)}
              placeholder="e.g., Asha Deshmukh"
            />
          </div>

          <div className="form-field">
            <label htmlFor="mobile_number">Mobile Number *</label>
            <input
              id="mobile_number"
              type="tel"
              required
              value={form.mobile_number}
              onChange={(e) => handleChange('mobile_number', e.target.value)}
              placeholder="e.g., +91 98765 43210"
            />
          </div>

          <div className="form-field">
            <label htmlFor="email">Email (Optional)</label>
            <input
              id="email"
              type="email"
              value={form.email}
              onChange={(e) => handleChange('email', e.target.value)}
              placeholder="patient@example.com"
            />
          </div>

          <div className="form-field">
            <label htmlFor="department_name">Department *</label>
            <select
              id="department_name"
              required
              value={form.department_name}
              onChange={(e) => handleChange('department_name', e.target.value)}
            >
              <option value="">Select Department</option>
              {departments.map((dept) => (
                <option key={dept.id} value={dept.name}>
                  {dept.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="doctor_name">Preferred Doctor (Optional)</label>
            <select
              id="doctor_name"
              value={form.doctor_name}
              onChange={(e) => handleChange('doctor_name', e.target.value)}
            >
              <option value="">Any Available Doctor (Staff Assigned)</option>
              {filteredDoctors.map((doc) => (
                <option key={doc.id} value={doc.name}>
                  {doc.name} — {doc.consultation_days}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="preferred_date">Preferred Date *</label>
            <input
              id="preferred_date"
              type="date"
              required
              min={todayStr}
              value={form.preferred_date}
              onChange={(e) => handleChange('preferred_date', e.target.value)}
            />
          </div>

          <div className="form-field">
            <label htmlFor="preferred_time">Preferred Time Window *</label>
            <select
              id="preferred_time"
              required
              value={form.preferred_time}
              onChange={(e) => handleChange('preferred_time', e.target.value)}
            >
              {TIME_SLOTS.map((slot) => (
                <option key={slot} value={slot}>
                  {slot}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-field">
          <label htmlFor="reason_for_visit">Reason for Visit / Brief Symptoms *</label>
          <textarea
            id="reason_for_visit"
            rows={3}
            required
            minLength={3}
            value={form.reason_for_visit}
            onChange={(e) => handleChange('reason_for_visit', e.target.value)}
            placeholder="Briefly describe the reason for your visit (e.g., routine checkup, follow-up consultation)..."
          />
        </div>

        <label className="consent-check">
          <input
            type="checkbox"
            checked={form.consent_given}
            onChange={(e) => handleChange('consent_given', e.target.checked)}
          />
          <span>
            I consent to SmartCare storing this appointment request for hospital staff review and
            contacting me to confirm availability. I understand this is a pilot demo and not an
            emergency service.
          </span>
        </label>

        <button type="submit" className="btn-primary btn-lg" disabled={submitting}>
          {submitting ? <Loader2 size={18} className="spin" /> : <CalendarCheck size={18} />}
          <span>{submitting ? 'Submitting Request...' : t.apptSubmit}</span>
        </button>
      </form>
    </div>
  );
}
