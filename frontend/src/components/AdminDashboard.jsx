import React, { useEffect, useState } from 'react';
import { Lock, LogOut, RefreshCw, Search, ShieldCheck } from 'lucide-react';
import { api } from '../services/api';

const STATUS_OPTIONS = [
  'Pending Review',
  'Contacted',
  'Confirmed by Staff',
  'Rescheduled',
  'Cancelled',
];

export default function AdminDashboard({ departments, onBackToPublic }) {
  const [token, setToken] = useState(() => sessionStorage.getItem('smartcare_admin_token') || '');
  const [adminUser, setAdminUser] = useState(() => sessionStorage.getItem('smartcare_admin_user') || '');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [dataError, setDataError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [savingId, setSavingId] = useState('');

  const fetchAppointments = async (activeToken = token, q = search, st = statusFilter) => {
    if (!activeToken) return;
    setLoading(true);
    setDataError('');
    try {
      const list = await api.getAdminAppointments(activeToken, { search: q, status: st });
      setAppointments(list);
    } catch (err) {
      setDataError(err.message || 'Failed to load appointment requests.');
      if (err.message?.toLowerCase().includes('expired') || err.message?.toLowerCase().includes('authentication')) {
        handleLogout();
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchAppointments(token, '', '');
    }
  }, [token]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    setLoggingIn(true);
    try {
      const res = await api.adminLogin(username, password);
      sessionStorage.setItem('smartcare_admin_token', res.access_token);
      sessionStorage.setItem('smartcare_admin_user', res.username);
      setToken(res.access_token);
      setAdminUser(res.username);
      setPassword('');
    } catch (err) {
      setAuthError(err.message || 'Invalid credentials.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem('smartcare_admin_token');
    sessionStorage.removeItem('smartcare_admin_user');
    setToken('');
    setAdminUser('');
    setAppointments([]);
  };

  const handleStatusUpdate = async (requestId, newStatus, staffNotes) => {
    setSavingId(requestId);
    setDataError('');
    try {
      const updated = await api.updateAppointmentStatus(token, requestId, {
        status: newStatus,
        staff_notes: staffNotes,
      });
      setAppointments((prev) => prev.map((item) => (item.request_id === requestId ? updated : item)));
    } catch (err) {
      setDataError(err.message || 'Failed to update status.');
    } finally {
      setSavingId('');
    }
  };

  if (!token) {
    return (
      <section className="section container">
        <div className="admin-login-card">
          <div className="admin-login-head">
            <Lock size={28} />
            <div>
              <h2>Hospital Staff Admin Portal</h2>
              <p>Protected access for reviewing and confirming patient appointment requests.</p>
            </div>
          </div>

          {authError && <div className="inline-alert error">{authError}</div>}

          <form onSubmit={handleLogin} className="admin-login-form">
            <div className="form-field">
              <label htmlFor="admin_username">Staff Username</label>
              <input
                id="admin_username"
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter staff username"
              />
            </div>

            <div className="form-field">
              <label htmlFor="admin_password">Password</label>
              <input
                id="admin_password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password (configured in backend .env)"
              />
            </div>

            <div className="admin-login-actions">
              <button type="submit" className="btn-primary" disabled={loggingIn}>
                <ShieldCheck size={18} />
                <span>{loggingIn ? 'Signing In...' : 'Sign In'}</span>
              </button>
              <button type="button" className="btn-outline" onClick={onBackToPublic}>
                Back to Public Site
              </button>
            </div>
          </form>
        </div>
      </section>
    );
  }

  return (
    <section className="section container">
      <div className="admin-bar">
        <div>
          <h2>Staff Admin Dashboard</h2>
          <p>
            Signed in as <strong>{adminUser}</strong> • Managing Appointment Requests & Departments
          </p>
        </div>
        <div className="admin-bar-actions">
          <button type="button" className="btn-outline btn-sm" onClick={onBackToPublic}>
            Public Website
          </button>
          <button type="button" className="btn-outline btn-sm" onClick={handleLogout}>
            <LogOut size={15} />
            <span>Logout</span>
          </button>
        </div>
      </div>

      <div className="admin-filters">
        <div className="search-box">
          <Search size={16} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Request ID, patient name, or department..."
          />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All Statuses</option>
          {STATUS_OPTIONS.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="btn-primary btn-sm"
          onClick={() => fetchAppointments(token, search, statusFilter)}
        >
          <RefreshCw size={15} />
          <span>Apply / Refresh</span>
        </button>
      </div>

      {dataError && <div className="inline-alert error">{dataError}</div>}

      <div className="table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Request ID</th>
              <th>Patient</th>
              <th>Department & Doctor</th>
              <th>Preferred Slot</th>
              <th>Reason</th>
              <th>Status & Staff Notes</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="empty-cell">
                  Loading appointment requests...
                </td>
              </tr>
            ) : appointments.length === 0 ? (
              <tr>
                <td colSpan={6} className="empty-cell">
                  No appointment requests found.
                </td>
              </tr>
            ) : (
              appointments.map((item) => (
                <AppointmentRow
                  key={item.request_id}
                  item={item}
                  saving={savingId === item.request_id}
                  onSave={handleStatusUpdate}
                />
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="admin-dept-summary">
        <h3>Active Hospital Departments ({departments.length})</h3>
        <div className="grid-3">
          {departments.map((dept) => (
            <div key={dept.id} className="mini-card">
              <strong>{dept.name}</strong>
              <p>{dept.floor_location}</p>
              <small>
                {dept.opd_hours} • {dept.phone_extension}
              </small>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function AppointmentRow({ item, saving, onSave }) {
  const [status, setStatus] = useState(item.status);
  const [notes, setNotes] = useState(item.staff_notes || '');

  return (
    <tr>
      <td>
        <strong>{item.request_id}</strong>
      </td>
      <td>
        <div>{item.patient_name}</div>
        <small>{item.mobile_number}</small>
        {item.email && <small className="block-text">{item.email}</small>}
      </td>
      <td>
        <div>{item.department_name}</div>
        <small>{item.doctor_name || 'Any Available Doctor'}</small>
      </td>
      <td>
        <div>{item.preferred_date}</div>
        <small>{item.preferred_time}</small>
      </td>
      <td className="reason-cell">{item.reason_for_visit}</td>
      <td>
        <div className="row-actions">
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            {STATUS_OPTIONS.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Staff notes..."
          />
          <button
            type="button"
            className="btn-primary btn-sm"
            disabled={saving}
            onClick={() => onSave(item.request_id, status, notes)}
          >
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </td>
    </tr>
  );
}
