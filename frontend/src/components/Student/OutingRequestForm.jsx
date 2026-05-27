import { useState } from 'react';
import clsx from 'clsx';
import { useToast } from '../common/Toast';
import { useSubmitPass } from '../../queries/passes';

const PURPOSE_OPTIONS = [
  'Weekend Home Visit',
  'Local Shopping',
  'Medical Emergency',
  'Other',
];

const INITIAL = (sid) => ({
  studentId: sid || '',
  roomNumber: '',
  destination: '',
  outboundAt: '',
  inboundAt: '',
  purposeCategory: PURPOSE_OPTIONS[0],
});

function OutingRequestForm({ studentId }) {
  const [form, setForm] = useState(INITIAL(studentId));
  const [error, setError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const toast = useToast();
  const submitMutation = useSubmitPass(studentId);

  function handleChange(e) {
    setForm((p) => ({ ...p, [e.target.name]: e.target.value }));
    if (error) setError(null);
    if (fieldErrors[e.target.name]) {
      setFieldErrors((p) => ({ ...p, [e.target.name]: null }));
    }
  }

  function validate() {
    const errs = {};
    if (form.outboundAt && form.inboundAt) {
      if (new Date(form.inboundAt) <= new Date(form.outboundAt)) {
        errs.inboundAt = 'Return time must be after departure time';
      }
    }
    if (form.outboundAt && new Date(form.outboundAt) <= new Date()) {
      errs.outboundAt = 'Departure time must be in the future';
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) return;
    setError(null);

    try {
      await submitMutation.mutateAsync({
        ...form,
        outboundAt: new Date(form.outboundAt).toISOString(),
        inboundAt: new Date(form.inboundAt).toISOString(),
      });
      setForm(INITIAL(studentId));
      toast('Outing request submitted successfully!', 'success');
    } catch (err) {
      setError(err.message);
      toast(err.message, 'error');
    }
  }

  const submitting = submitMutation.isPending;

  return (
    <form onSubmit={handleSubmit} className="card p-4 sm:p-6">
      <h3 className="text-lg font-bold text-brand mb-5">New Outing Request</h3>

      {error && (
        <div className="mb-4 rounded-lg border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">
          {error}
        </div>
      )}

      <div className="grid sm:grid-cols-2 gap-3 mb-3">
        <div>
          <label className="label">Student ID</label>
          <input
            name="studentId"
            value={form.studentId}
            onChange={handleChange}
            required
            placeholder="e.g. 2021CS001"
            className="input"
          />
        </div>
        <div>
          <label className="label">Room Number</label>
          <input
            name="roomNumber"
            value={form.roomNumber}
            onChange={handleChange}
            required
            placeholder="e.g. A-204"
            className="input"
          />
        </div>
      </div>

      <div className="mb-3">
        <label className="label">Destination</label>
        <input
          name="destination"
          value={form.destination}
          onChange={handleChange}
          required
          placeholder="Where are you going?"
          className="input"
        />
      </div>

      <div className="grid sm:grid-cols-2 gap-3 mb-3">
        <div>
          <label className="label">Outbound Date & Time</label>
          <input
            type="datetime-local"
            name="outboundAt"
            value={form.outboundAt}
            onChange={handleChange}
            required
            className={clsx('input', fieldErrors.outboundAt && 'border-rose-500')}
          />
          {fieldErrors.outboundAt && (
            <p className="mt-1 text-[11px] text-rose-600">{fieldErrors.outboundAt}</p>
          )}
        </div>
        <div>
          <label className="label">Inbound Date & Time</label>
          <input
            type="datetime-local"
            name="inboundAt"
            value={form.inboundAt}
            onChange={handleChange}
            required
            className={clsx('input', fieldErrors.inboundAt && 'border-rose-500')}
          />
          {fieldErrors.inboundAt && (
            <p className="mt-1 text-[11px] text-rose-600">{fieldErrors.inboundAt}</p>
          )}
        </div>
      </div>

      <div className="mb-5">
        <label className="label">Purpose Category</label>
        <select
          name="purposeCategory"
          value={form.purposeCategory}
          onChange={handleChange}
          className="input"
        >
          {PURPOSE_OPTIONS.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      </div>

      <button type="submit" disabled={submitting} className="btn-primary w-full py-3 text-base">
        {submitting ? 'Submitting…' : 'Submit Request'}
      </button>
    </form>
  );
}

export default OutingRequestForm;
