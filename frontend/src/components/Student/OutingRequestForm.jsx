import React, { useState } from 'react';
import { api } from '../../services/api';
import { useToast } from '../common/Toast';

const PURPOSE_OPTIONS = [
  'Weekend Home Visit',
  'Local Shopping',
  'Medical Emergency',
  'Other',
];

function OutingRequestForm({ studentId, onSuccess }) {
  const [form, setForm] = useState({
    studentId: studentId || '',
    roomNumber: '',
    destination: '',
    outboundAt: '',
    inboundAt: '',
    purposeCategory: PURPOSE_OPTIONS[0],
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const toast = useToast();

  function handleChange(e) {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
    if (error) setError(null);
    if (fieldErrors[e.target.name]) {
      setFieldErrors(prev => ({ ...prev, [e.target.name]: null }));
    }
  }

  function validate() {
    const errors = {};
    if (form.outboundAt && form.inboundAt) {
      const out = new Date(form.outboundAt);
      const inb = new Date(form.inboundAt);
      if (inb <= out) {
        errors.inboundAt = 'Return time must be after departure time';
      }
    }
    if (form.outboundAt) {
      const out = new Date(form.outboundAt);
      if (out <= new Date()) {
        errors.outboundAt = 'Departure time must be in the future';
      }
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    setError(null);

    try {
      const result = await api.submitPass({
        ...form,
        outboundAt: new Date(form.outboundAt).toISOString(),
        inboundAt: new Date(form.inboundAt).toISOString(),
      });
      setForm({
        studentId: form.studentId,
        roomNumber: '',
        destination: '',
        outboundAt: '',
        inboundAt: '',
        purposeCategory: PURPOSE_OPTIONS[0],
      });
      toast('Outing request submitted successfully!', 'success');
      if (onSuccess) onSuccess(result);
    } catch (err) {
      setError(err.message);
      toast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} style={formStyles.container}>
      <h3 style={formStyles.heading}>New Outing Request</h3>

      {error && <div style={formStyles.error}>{error}</div>}

      <div style={formStyles.row}>
        <div style={formStyles.field}>
          <label style={formStyles.label}>Student ID</label>
          <input
            name="studentId"
            value={form.studentId}
            onChange={handleChange}
            required
            style={formStyles.input}
            placeholder="e.g. 2021CS001"
          />
        </div>
        <div style={formStyles.field}>
          <label style={formStyles.label}>Room Number</label>
          <input
            name="roomNumber"
            value={form.roomNumber}
            onChange={handleChange}
            required
            style={formStyles.input}
            placeholder="e.g. A-204"
          />
        </div>
      </div>

      <div style={formStyles.field}>
        <label style={formStyles.label}>Destination</label>
        <input
          name="destination"
          value={form.destination}
          onChange={handleChange}
          required
          style={formStyles.input}
          placeholder="Where are you going?"
        />
      </div>

      <div style={formStyles.row}>
        <div style={formStyles.field}>
          <label style={formStyles.label}>Outbound Date & Time</label>
          <input
            name="outboundAt"
            type="datetime-local"
            value={form.outboundAt}
            onChange={handleChange}
            required
            style={{
              ...formStyles.input,
              borderColor: fieldErrors.outboundAt ? '#dc3545' : '#ced4da',
            }}
          />
          {fieldErrors.outboundAt && <span style={formStyles.fieldError}>{fieldErrors.outboundAt}</span>}
        </div>
        <div style={formStyles.field}>
          <label style={formStyles.label}>Inbound Date & Time</label>
          <input
            name="inboundAt"
            type="datetime-local"
            value={form.inboundAt}
            onChange={handleChange}
            required
            style={{
              ...formStyles.input,
              borderColor: fieldErrors.inboundAt ? '#dc3545' : '#ced4da',
            }}
          />
          {fieldErrors.inboundAt && <span style={formStyles.fieldError}>{fieldErrors.inboundAt}</span>}
        </div>
      </div>

      <div style={formStyles.field}>
        <label style={formStyles.label}>Purpose Category</label>
        <select
          name="purposeCategory"
          value={form.purposeCategory}
          onChange={handleChange}
          style={formStyles.input}
        >
          {PURPOSE_OPTIONS.map(opt => (
            <option key={opt} value={opt}>{opt}</option>
          ))}
        </select>
      </div>

      <button
        type="submit"
        disabled={submitting}
        style={{
          ...formStyles.submitBtn,
          opacity: submitting ? 0.6 : 1,
        }}
      >
        {submitting ? 'Submitting...' : 'Submit Request'}
      </button>
    </form>
  );
}

const formStyles = {
  container: {
    background: '#fff',
    padding: '24px',
    borderRadius: '10px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
    border: '1px solid #e9ecef',
  },
  heading: {
    fontSize: '18px',
    fontWeight: 600,
    marginBottom: '20px',
    color: '#1a1a2e',
  },
  error: {
    padding: '10px 14px',
    background: '#f8d7da',
    color: '#721c24',
    borderRadius: '6px',
    marginBottom: '16px',
    fontSize: '13px',
    border: '1px solid #f5c6cb',
  },
  row: {
    display: 'flex',
    gap: '12px',
    flexWrap: 'wrap',
  },
  field: {
    flex: '1 1 200px',
    marginBottom: '14px',
  },
  label: {
    display: 'block',
    fontSize: '13px',
    fontWeight: 600,
    color: '#495057',
    marginBottom: '4px',
  },
  input: {
    width: '100%',
    padding: '8px 12px',
    fontSize: '14px',
    border: '1.5px solid #ced4da',
    borderRadius: '6px',
    outline: 'none',
    transition: 'border-color 0.15s',
  },
  fieldError: {
    display: 'block',
    fontSize: '11px',
    color: '#dc3545',
    marginTop: '3px',
  },
  submitBtn: {
    width: '100%',
    padding: '10px',
    fontSize: '15px',
    fontWeight: 600,
    color: '#fff',
    background: '#1a1a2e',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    marginTop: '8px',
  },
};

export default OutingRequestForm;
