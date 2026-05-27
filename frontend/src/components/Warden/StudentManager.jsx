import { useRef, useState } from 'react';
import clsx from 'clsx';
import * as XLSX from 'xlsx';
import ConfirmDialog from '../common/ConfirmDialog';
import { useToast } from '../common/Toast';
import {
  useStudents,
  useUploadStudents,
  useDeleteStudent,
  useToggleStudent,
} from '../../queries/students';

const FIELD_ALIASES = {
  studentId: ['studentid', 'student id', 'roll', 'rollno', 'roll no', 'roll number', 'id'],
  name: ['name', 'student name', 'full name'],
  roomNumber: ['room', 'room number', 'roomno', 'room no'],
  email: ['email', 'mail'],
  phone: ['phone', 'mobile', 'contact', 'phone number'],
  course: ['course', 'branch', 'department', 'class'],
};

function normaliseKey(k) {
  return String(k || '').toLowerCase().trim();
}

function pickField(row, target) {
  const aliases = FIELD_ALIASES[target];
  for (const key of Object.keys(row)) {
    const norm = normaliseKey(key);
    if (aliases.includes(norm)) return String(row[key] ?? '').trim();
  }
  return '';
}

function parseSheet(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        if (!sheetName) return reject(new Error('Workbook has no sheets'));
        const sheet = workbook.Sheets[sheetName];
        const json = XLSX.utils.sheet_to_json(sheet, { defval: '' });
        const rows = json
          .map((row) => ({
            studentId: pickField(row, 'studentId'),
            name: pickField(row, 'name'),
            roomNumber: pickField(row, 'roomNumber'),
            email: pickField(row, 'email'),
            phone: pickField(row, 'phone'),
            course: pickField(row, 'course'),
          }))
          .filter((r) => r.studentId);
        resolve(rows);
      } catch (err) {
        reject(err);
      }
    };
    reader.readAsArrayBuffer(file);
  });
}

function downloadTemplate() {
  const ws = XLSX.utils.json_to_sheet([
    { 'Student ID': 'STU101', Name: 'Aarav Sharma', 'Room Number': 'A-101', Email: 'aarav@college.edu', Phone: '9876543210', Course: 'B.Tech CSE' },
    { 'Student ID': 'STU102', Name: 'Diya Patel', 'Room Number': 'B-204', Email: '', Phone: '', Course: 'B.Tech ECE' },
  ]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Students');
  XLSX.writeFile(wb, 'gatepass-students-template.xlsx');
}

function StudentManager({ wardenId }) {
  const toast = useToast();
  const inputRef = useRef(null);
  const studentsQuery = useStudents();
  const uploadMutation = useUploadStudents();
  const deleteMutation = useDeleteStudent();
  const toggleMutation = useToggleStudent();

  const [preview, setPreview] = useState([]);
  const [parsing, setParsing] = useState(false);
  const [search, setSearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  async function handleFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setParsing(true);
    try {
      const rows = await parseSheet(file);
      if (rows.length === 0) {
        toast('No valid rows found. Make sure your sheet has a "Student ID" column.', 'warning');
        setPreview([]);
      } else {
        setPreview(rows);
        toast(`Parsed ${rows.length} student(s). Review and confirm to enroll.`, 'info');
      }
    } catch (err) {
      toast(err.message || 'Failed to parse file', 'error');
    } finally {
      setParsing(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  async function handleConfirmUpload() {
    if (preview.length === 0) return;
    try {
      const res = await uploadMutation.mutateAsync({ wardenId, rows: preview });
      toast(`Roster updated: ${res.inserted} added, ${res.updated} updated`, 'success');
      setPreview([]);
    } catch (err) {
      toast(err.message || 'Upload failed', 'error');
    }
  }

  async function handleDelete(studentId) {
    try {
      await deleteMutation.mutateAsync(studentId);
      toast(`${studentId} removed from roster`, 'info');
    } catch (err) {
      toast(err.message || 'Delete failed', 'error');
    } finally {
      setDeleteTarget(null);
    }
  }

  async function handleToggle(studentId) {
    try {
      const updated = await toggleMutation.mutateAsync(studentId);
      toast(
        updated.isActive
          ? `${updated.studentId} enabled`
          : `${updated.studentId} blocked from logging in`,
        'info'
      );
    } catch (err) {
      toast(err.message || 'Toggle failed', 'error');
    }
  }

  const students = studentsQuery.data || [];
  const query = search.trim().toLowerCase();
  const filtered = query
    ? students.filter(
        (s) =>
          s.studentId.toLowerCase().includes(query) ||
          (s.name || '').toLowerCase().includes(query) ||
          (s.roomNumber || '').toLowerCase().includes(query)
      )
    : students;

  return (
    <div className="space-y-5">
      <div className="card-padded">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
          <div>
            <h3 className="text-base font-bold text-brand">Upload Student Roster</h3>
            <p className="text-xs text-slate-500 mt-1">
              Only students in this list can sign in to the Student portal. Upload an
              Excel (.xlsx, .xls) or CSV file with a <span className="font-mono">Student ID</span> column.
            </p>
          </div>
          <button
            type="button"
            onClick={downloadTemplate}
            className="btn-outline text-xs py-1.5"
          >
            ⬇ Download Template
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <input
            ref={inputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleFile}
            disabled={parsing || uploadMutation.isPending}
            className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-brand file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-brand-dark file:cursor-pointer"
          />
          {parsing && <span className="text-xs text-slate-500">Parsing…</span>}
        </div>

        {preview.length > 0 && (
          <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <div>
                <p className="text-sm font-semibold text-amber-900">
                  Preview · {preview.length} student(s) ready to enroll
                </p>
                <p className="text-xs text-amber-700 mt-0.5">
                  Existing students will be updated. New IDs will be added.
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setPreview([])}
                  className="btn border border-slate-300 bg-white text-slate-700 text-xs py-1.5"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmUpload}
                  disabled={uploadMutation.isPending}
                  className="btn-primary text-xs py-1.5"
                >
                  {uploadMutation.isPending ? 'Uploading…' : 'Confirm & Enroll'}
                </button>
              </div>
            </div>
            <div className="max-h-48 overflow-y-auto rounded-lg border border-amber-200 bg-white">
              <table className="w-full text-xs">
                <thead className="bg-amber-100 text-amber-900 sticky top-0">
                  <tr>
                    {['Student ID', 'Name', 'Room', 'Email', 'Phone', 'Course'].map((h) => (
                      <th key={h} className="px-2 py-1.5 text-left font-semibold">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {preview.slice(0, 50).map((row, i) => (
                    <tr key={`${row.studentId}-${i}`} className="border-t border-amber-100">
                      <td className="px-2 py-1 font-mono">{row.studentId}</td>
                      <td className="px-2 py-1">{row.name || '—'}</td>
                      <td className="px-2 py-1">{row.roomNumber || '—'}</td>
                      <td className="px-2 py-1">{row.email || '—'}</td>
                      <td className="px-2 py-1">{row.phone || '—'}</td>
                      <td className="px-2 py-1">{row.course || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {preview.length > 50 && (
                <div className="px-2 py-1.5 text-xs text-amber-800 text-center border-t border-amber-200">
                  …and {preview.length - 50} more
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <div>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <h3 className="text-lg font-bold text-brand">
            Enrolled Students{' '}
            <span className="text-sm font-normal text-slate-500">({filtered.length})</span>
          </h3>
          <div className="flex gap-2 w-full sm:w-auto">
            <input
              placeholder="Search ID, name, or room"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input flex-1 sm:w-64 text-sm"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="btn border border-slate-300 bg-white text-slate-600 text-sm py-2"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {studentsQuery.isLoading ? (
          <div className="card-padded text-center text-sm text-slate-500">Loading…</div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <div className="text-4xl mb-3">📋</div>
            <p className="text-base font-semibold text-slate-600">
              {students.length === 0 ? 'No students enrolled yet' : 'No matching students'}
            </p>
            <p className="text-sm text-slate-400 mt-1">
              {students.length === 0
                ? 'Upload your roster Excel above to allow student logins.'
                : 'Try a different search.'}
            </p>
          </div>
        ) : (
          <div className="card overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-slate-50 text-left text-xs font-semibold text-slate-600 uppercase tracking-wide">
                  {['Student ID', 'Name', 'Room', 'Course', 'Status', 'Actions'].map((h) => (
                    <th key={h} className="px-3 py-2.5 border-b-2 border-slate-200 whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((s) => (
                  <tr key={s.studentId} className="border-b border-slate-100 hover:bg-slate-50/80">
                    <td className="px-3 py-2 font-mono text-xs">{s.studentId}</td>
                    <td className="px-3 py-2">{s.name || '—'}</td>
                    <td className="px-3 py-2">{s.roomNumber || '—'}</td>
                    <td className="px-3 py-2">{s.course || '—'}</td>
                    <td className="px-3 py-2">
                      <span
                        className={clsx(
                          'rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide',
                          s.isActive
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-slate-200 text-slate-600'
                        )}
                      >
                        {s.isActive ? 'Active' : 'Blocked'}
                      </span>
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggle(s.studentId)}
                          className="text-xs text-slate-600 hover:text-brand underline"
                        >
                          {s.isActive ? 'Block' : 'Unblock'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(s)}
                          className="text-xs text-rose-600 hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="px-3 py-2 text-right text-xs text-slate-400 border-t border-slate-100">
              Showing {filtered.length} of {students.length} student{students.length !== 1 ? 's' : ''}
            </div>
          </div>
        )}
      </div>

      {deleteTarget && (
        <ConfirmDialog
          title={`Remove ${deleteTarget.studentId}?`}
          message={`This will remove ${deleteTarget.name || deleteTarget.studentId} from the enrolled roster. They will no longer be able to sign in until re-added.`}
          confirmLabel="Yes, Remove"
          confirmStyle="danger"
          onConfirm={() => handleDelete(deleteTarget.studentId)}
          onCancel={() => setDeleteTarget(null)}
          busy={deleteMutation.isPending}
        />
      )}
    </div>
  );
}

export default StudentManager;
