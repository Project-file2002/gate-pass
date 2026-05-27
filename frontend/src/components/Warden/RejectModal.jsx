import { useEffect, useRef, useState } from 'react';

function RejectModal({ pass, onConfirm, onCancel }) {
  const [reason, setReason] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  function handleSubmit(e) {
    e.preventDefault();
    if (reason.trim()) onConfirm(pass.passId, reason.trim());
  }

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/50 px-4 animate-fade-in"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white p-7 shadow-2xl animate-fade-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 mb-3">
          <span className="text-2xl">🚫</span>
          <h3 className="text-lg font-bold text-brand">Reject Pass #{pass.passId}</h3>
        </div>

        <p className="text-sm text-slate-600 bg-slate-50 rounded-lg px-3 py-2.5 mb-5 leading-relaxed">
          Student: <strong>{pass.studentId}</strong> (Room {pass.roomNumber})
          <br />
          Destination: {pass.destination}
        </p>

        <form onSubmit={handleSubmit}>
          <label className="label">Mandatory Rejection Reason</label>
          <textarea
            ref={inputRef}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Parent permission missing, Incomplete details..."
            rows={3}
            required
            className="input resize-y min-h-[80px]"
          />

          <div className="flex justify-end gap-2 mt-5">
            <button type="button" onClick={onCancel} className="btn border border-slate-300 bg-white text-slate-700">
              Cancel
            </button>
            <button
              type="submit"
              disabled={!reason.trim()}
              className="btn-danger"
            >
              Confirm Rejection
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default RejectModal;
