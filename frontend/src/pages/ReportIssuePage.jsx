import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import {
  MapPin,
  Crosshair,
  Upload,
  X,
  Shield,
  CheckCircle2,
  AlertTriangle,
  Copy,
  Search,
  Printer,
  ChevronRight,
  ChevronLeft,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { api } from '../lib/api';
import { IssueMap } from '../components/map/IssueMap';
import { StatusBadge } from '../components/common/StatusBadge';
import { ReportBannerIllustration } from '../components/illustrations/CivicIllustrations';
import { compressImageFile } from '../lib/imageUtils';
import { useToast } from '../context/ToastContext';

const STEPS = [
  { id: 1, title: 'Category' },
  { id: 2, title: 'Details & Photos' },
  { id: 3, title: 'Pin Location' },
  { id: 4, title: 'Privacy & Submit' },
];

export function ReportIssuePage() {
  const { showToast } = useToast();
  const [step, setStep] = useState(1);

  const [form, setForm] = useState({
    categoryId: '',
    subcategory: '',
    title: '',
    description: '',
    severity: '',
    street: '',
    locality: '',
    landmark: '',
    isAnonymous: false,
    reporterName: '',
    reporterContact: '',
    consentGiven: false,
  });

  const [position, setPosition] = useState({ latitude: 12.9716, longitude: 77.5946 });
  const [locationSearch, setLocationSearch] = useState('');
  const [searchingLocation, setSearchingLocation] = useState(false);
  const [locating, setLocating] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [errorMsg, setErrorMsg] = useState('');
  const [duplicates, setDuplicates] = useState([]);
  const [showDuplicatePrompt, setShowDuplicatePrompt] = useState(false);
  const [confirmation, setConfirmation] = useState(null);

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => (await api.get('/categories')).data.data,
  });

  const selectedCategory = categories.find((c) => c._id === form.categoryId);
  const subcategories = selectedCategory?.subcategories?.filter((s) => s.isActive) || [];

  async function processIncomingFiles(incomingList) {
    const picked = Array.from(incomingList || []).slice(0, 5 - files.length);
    if (!picked.length) return;

    setCompressing(true);
    try {
      const compressed = await Promise.all(picked.map((f) => compressImageFile(f)));
      const nextFiles = [...files, ...compressed].slice(0, 5);
      setFiles(nextFiles);
      setPreviews(nextFiles.map((f) => URL.createObjectURL(f)));
      showToast(`${compressed.length} photo(s) optimized and added`, 'success');
    } finally {
      setCompressing(false);
    }
  }

  function removeFile(index) {
    const next = files.filter((_, i) => i !== index);
    setFiles(next);
    setPreviews(next.map((f) => URL.createObjectURL(f)));
  }

  async function reverseGeocodeAndFill(lat, lng) {
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`
      );
      const data = await res.json();
      const addr = data?.address;
      if (!addr) return;
      const detectedStreet = addr.road || addr.pedestrian || addr.residential || '';
      const detectedLocality =
        addr.suburb || addr.neighbourhood || addr.city_district || addr.town || addr.city || '';
      setForm((prev) => ({
        ...prev,
        street: prev.street || detectedStreet,
        locality: prev.locality || detectedLocality,
      }));
    } catch {
      // Silent fallback if Nominatim is rate-limited
    }
  }

  function handleSelectMapLocation(coords) {
    setPosition(coords);
    reverseGeocodeAndFill(coords.latitude, coords.longitude);
  }

  function handleUseCurrentLocation() {
    if (!navigator.geolocation) {
      setErrorMsg('Geolocation is not supported by your browser.');
      return;
    }
    setLocating(true);
    setErrorMsg('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = {
          latitude: Number(pos.coords.latitude.toFixed(6)),
          longitude: Number(pos.coords.longitude.toFixed(6)),
        };
        setPosition(coords);
        reverseGeocodeAndFill(coords.latitude, coords.longitude);
        setLocating(false);
        showToast('Current location detected', 'success');
      },
      (err) => {
        setErrorMsg(`Could not access location: ${err.message}`);
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  async function handleLocationSearch() {
    if (!locationSearch.trim()) return;
    setSearchingLocation(true);
    setErrorMsg('');
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(locationSearch)}&limit=1`
      );
      const data = await res.json();
      if (data && data.length > 0) {
        const coords = {
          latitude: Number(parseFloat(data[0].lat).toFixed(6)),
          longitude: Number(parseFloat(data[0].lon).toFixed(6)),
        };
        setPosition(coords);
        reverseGeocodeAndFill(coords.latitude, coords.longitude);
      } else {
        setErrorMsg('Location not found. Try a broader area or click directly on the map.');
      }
    } catch {
      setErrorMsg('Location search unavailable. Please click directly on the map.');
    } finally {
      setSearchingLocation(false);
    }
  }

  const submitMutation = useMutation({
    mutationFn: async () => {
      const fd = new FormData();
      fd.append('title', form.title.trim());
      fd.append('description', form.description.trim());
      fd.append('categoryId', form.categoryId);
      fd.append('subcategory', form.subcategory);
      if (form.severity) fd.append('severity', form.severity);
      fd.append('latitude', String(position.latitude));
      fd.append('longitude', String(position.longitude));
      fd.append('street', form.street.trim());
      fd.append('locality', form.locality.trim());
      fd.append('landmark', form.landmark.trim());
      fd.append('isAnonymous', String(form.isAnonymous));
      if (!form.isAnonymous) {
        fd.append('reporterName', form.reporterName.trim());
        fd.append('reporterContact', form.reporterContact.trim());
        fd.append('consentGiven', String(form.consentGiven));
      }
      files.forEach((f) => fd.append('images', f));

      const res = await api.post('/issues', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return res.data.data;
    },
    onSuccess: (data) => {
      setConfirmation(data);
      setShowDuplicatePrompt(false);
      showToast('Issue reported successfully!', 'success');
    },
    onError: (err) => {
      const msg = err.response?.data?.message || 'Failed to submit issue. Please check all fields.';
      const details = err.response?.data?.details;
      setErrorMsg(details ? `${msg}: ${details.map((d) => d.message).join(', ')}` : msg);
    },
  });

  function validateStep(currentStep) {
    setErrorMsg('');
    if (currentStep === 1) {
      if (!form.categoryId || !form.subcategory) {
        setErrorMsg('Please select both a main category and a subcategory.');
        return false;
      }
    } else if (currentStep === 2) {
      if (form.title.trim().length < 5) {
        setErrorMsg('Issue title must be at least 5 characters.');
        return false;
      }
      if (form.description.trim().length < 10) {
        setErrorMsg('Please provide a detailed description (at least 10 characters).');
        return false;
      }
    } else if (currentStep === 3) {
      if (form.locality.trim().length < 2) {
        setErrorMsg('Please enter the locality or neighborhood.');
        return false;
      }
    }
    return true;
  }

  function handleNextStep() {
    if (validateStep(step)) {
      setStep((s) => Math.min(4, s + 1));
    }
  }

  async function handleFormSubmit(e, skipDuplicateCheck = false) {
    e?.preventDefault();
    setErrorMsg('');

    if (!validateStep(1) || !validateStep(2) || !validateStep(3)) return;

    if (!form.isAnonymous && (form.reporterName.trim() || form.reporterContact.trim()) && !form.consentGiven) {
      setErrorMsg('Please confirm consent to store your optional contact details for updates, or enable anonymous reporting.');
      return;
    }

    if (!skipDuplicateCheck) {
      try {
        const dupRes = await api.post('/issues/check-duplicates', {
          categoryId: form.categoryId,
          subcategory: form.subcategory,
          latitude: position.latitude,
          longitude: position.longitude,
        });
        if (dupRes.data.data.hasPotentialDuplicates) {
          setDuplicates(dupRes.data.data.duplicates);
          setShowDuplicatePrompt(true);
          return;
        }
      } catch {
        // Proceed if duplicate check fails
      }
    }

    submitMutation.mutate();
  }

  async function handleSupportExisting(issueId) {
    try {
      await api.post(`/issues/${issueId}/upvote`);
      setDuplicates((prev) =>
        prev.map((d) => (d._id === issueId ? { ...d, upvotes: d.upvotes + 1, supported: true } : d))
      );
      showToast('Upvoted existing report!', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not upvote this issue.', 'error');
    }
  }

  if (confirmation) {
    const { issue, trackingCredentials } = confirmation;
    const trackUrl = `${window.location.origin}/track?ref=${encodeURIComponent(trackingCredentials.referenceId)}&token=${encodeURIComponent(trackingCredentials.trackingToken)}`;

    return (
      <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        <div className="rounded-2xl border border-emerald-200 bg-white p-8 shadow-sm">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <h1 className="mt-4 text-2xl font-bold text-slate-900">Issue Reported Successfully</h1>
              <p className="mt-1 text-sm text-slate-600">
                Save or print this receipt to track resolution progress anytime without an account.
              </p>
            </div>
            <div className="hidden rounded-xl border border-slate-200 bg-white p-2 sm:block">
              <QRCodeSVG value={trackUrl} size={96} />
              <p className="mt-1 text-center text-[10px] text-slate-500">Scan to Track</p>
            </div>
          </div>

          <div className="mt-6 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-5">
            <div>
              <p className="text-xs font-medium uppercase text-slate-500">Complaint Reference ID</p>
              <p className="mt-0.5 font-mono text-lg font-bold text-slate-900">
                {trackingCredentials.referenceId}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium uppercase text-slate-500">Secure Tracking Token</p>
              <p className="mt-0.5 break-all font-mono text-sm font-semibold text-blue-700">
                {trackingCredentials.trackingToken}
              </p>
            </div>
            <div className="flex flex-wrap gap-2 pt-1 print:hidden">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(
                    `Reference ID: ${trackingCredentials.referenceId}\nTracking Token: ${trackingCredentials.trackingToken}`
                  );
                  showToast('Tracking credentials copied to clipboard', 'success');
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                <Copy className="h-3.5 w-3.5" />
                Copy Credentials
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                <Printer className="h-3.5 w-3.5" />
                Print / Save PDF Receipt
              </button>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3 print:hidden">
            <Link
              to={`/track?ref=${encodeURIComponent(trackingCredentials.referenceId)}&token=${encodeURIComponent(trackingCredentials.trackingToken)}`}
              className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Track This Issue
            </Link>
            <Link
              to={`/issues/${issue._id}`}
              className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              View Public Page
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col items-start justify-between gap-4 rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-50 via-white to-slate-50 p-6 sm:flex-row sm:items-center">
        <div>
          <span className="inline-block rounded-full bg-blue-100 px-3 py-0.5 text-xs font-semibold text-blue-700">
            Citizen Reporting · Step {step} of 4
          </span>
          <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">Report a Civic Issue</h1>
          <p className="mt-1 max-w-xl text-sm text-slate-600">
            No account required. Follow the 4 quick steps below to submit your report.
          </p>
        </div>
        <ReportBannerIllustration className="hidden h-24 w-36 shrink-0 sm:block" />
      </div>

      {/* Progress Stepper */}
      <nav aria-label="Report progress" className="mb-8">
        <ol className="grid grid-cols-4 gap-2">
          {STEPS.map((s) => {
            const isCurrent = step === s.id;
            const isDone = step > s.id;
            return (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => {
                    if (s.id < step || validateStep(step)) setStep(s.id);
                  }}
                  aria-current={isCurrent ? 'step' : undefined}
                  className={`flex w-full flex-col items-start rounded-xl border p-3 text-left transition ${
                    isCurrent
                      ? 'border-blue-600 bg-blue-50/70 text-blue-900'
                      : isDone
                      ? 'border-emerald-200 bg-emerald-50/50 text-emerald-800'
                      : 'border-slate-200 bg-white text-slate-500'
                  }`}
                >
                  <span className="text-[11px] font-bold uppercase">Step {s.id}</span>
                  <span className="mt-0.5 truncate text-xs font-semibold sm:text-sm">{s.title}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      {errorMsg && (
        <div
          role="alert"
          aria-live="assertive"
          className="mb-6 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {showDuplicatePrompt && (
        <div className="mb-6 rounded-2xl border border-amber-300 bg-amber-50 p-6 shadow-sm">
          <h2 className="text-base font-bold text-amber-900">
            Similar Unresolved Issues Found Nearby
          </h2>
          <p className="mt-1 text-sm text-amber-800">
            We found existing reports in the same category near this location. You can upvote an
            existing issue to boost its priority, or continue submitting a new report.
          </p>
          <div className="mt-4 space-y-3">
            {duplicates.map((dup) => (
              <div
                key={dup._id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-white p-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-slate-500">{dup.referenceId}</span>
                    <StatusBadge status={dup.status} />
                  </div>
                  <p className="mt-1 font-semibold text-slate-900">{dup.title}</p>
                  <p className="text-xs text-slate-600">{dup.address?.locality}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={dup.supported}
                    onClick={() => handleSupportExisting(dup._id)}
                    className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-60"
                  >
                    {dup.supported ? `Supported (${dup.upvotes})` : `Support Existing (${dup.upvotes})`}
                  </button>
                  <Link
                    to={`/issues/${dup._id}`}
                    className="text-xs font-medium text-slate-600 hover:underline"
                  >
                    View
                  </Link>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => handleFormSubmit(null, true)}
              disabled={submitMutation.isPending}
              className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Submit as New Issue Anyway
            </button>
            <button
              type="button"
              onClick={() => setShowDuplicatePrompt(false)}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700"
            >
              Edit Location / Details
            </button>
          </div>
        </div>
      )}

      <form onSubmit={(e) => handleFormSubmit(e, false)} className="space-y-6">
        {/* Step 1: Category */}
        {step === 1 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">1. Select Category & Subcategory</h2>
            <p className="mt-1 text-xs text-slate-500">
              Choose the category that best describes the civic issue.
            </p>
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Main Category <span className="text-rose-500">*</span>
                </label>
                <select
                  required
                  value={form.categoryId}
                  onChange={(e) =>
                    setForm({ ...form, categoryId: e.target.value, subcategory: '' })
                  }
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
                >
                  <option value="">Select category...</option>
                  {categories.map((cat) => (
                    <option key={cat._id} value={cat._id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Subcategory <span className="text-rose-500">*</span>
                </label>
                <select
                  required
                  disabled={!form.categoryId}
                  value={form.subcategory}
                  onChange={(e) => setForm({ ...form, subcategory: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none disabled:bg-slate-100"
                >
                  <option value="">Select subcategory...</option>
                  {subcategories.map((sub) => (
                    <option key={sub._id || sub.slug} value={sub.name}>
                      {sub.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Perceived Severity (optional)
                </label>
                <select
                  value={form.severity}
                  onChange={(e) => setForm({ ...form, severity: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
                >
                  <option value="">Auto-detect from category</option>
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                  <option value="Critical">Critical (Safety Hazard)</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Step 2: Details & Drag-Drop Compressed Photos */}
        {step === 2 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">2. Describe Issue & Attach Photos</h2>
              <p className="mt-1 text-xs text-slate-500">
                Photos are automatically compressed before upload for fast submission.
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">
                Issue Title <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                minLength={5}
                maxLength={150}
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g., Deep pothole near Central Market intersection"
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">
                Detailed Description <span className="text-rose-500">*</span>
              </label>
              <textarea
                required
                rows={4}
                minLength={10}
                maxLength={3000}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Describe the issue, safety risks, and how long it has been present..."
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  processIncomingFiles(e.dataTransfer.files);
                }}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 transition ${
                  dragActive
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-slate-300 bg-slate-50 hover:border-blue-400 hover:bg-blue-50/40'
                }`}
              >
                <Upload className="h-6 w-6 text-slate-400" />
                <span className="mt-2 text-sm font-medium text-slate-700">
                  {compressing
                    ? 'Compressing images...'
                    : 'Drag & drop photos here, or click to browse (max 5)'}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  onChange={(e) => processIncomingFiles(e.target.files)}
                  className="hidden"
                />
              </label>

              {previews.length > 0 && (
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
                  {previews.map((src, idx) => (
                    <div key={src} className="relative overflow-hidden rounded-lg border border-slate-200">
                      <img src={src} alt={`Upload ${idx + 1}`} className="h-24 w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => removeFile(idx)}
                        className="absolute right-1 top-1 rounded-full bg-slate-900/70 p-1 text-white hover:bg-rose-600"
                        aria-label="Remove image"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Step 3: Location with Reverse Geocoding */}
        {step === 3 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">3. Pin Issue Location</h2>
                <p className="text-xs text-slate-500">
                  Click on the map or use GPS—Street & Locality will auto-fill automatically.
                </p>
              </div>
              <button
                type="button"
                onClick={handleUseCurrentLocation}
                disabled={locating}
                className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100"
              >
                <Crosshair className="h-4 w-4" />
                {locating ? 'Detecting...' : 'Use Current Location'}
              </button>
            </div>

            <div className="mt-4 flex gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={locationSearch}
                  onChange={(e) => setLocationSearch(e.target.value)}
                  placeholder="Search street, area, or city to center map..."
                  className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={handleLocationSearch}
                disabled={searchingLocation}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                {searchingLocation ? 'Searching...' : 'Find'}
              </button>
            </div>

            <div className="mt-4">
              <IssueMap
                selectable
                selectedPosition={position}
                onSelectLocation={handleSelectMapLocation}
                height="320px"
              />
              <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
                <MapPin className="h-3.5 w-3.5 text-blue-600" />
                Coordinates: {position.latitude.toFixed(5)}, {position.longitude.toFixed(5)}
              </p>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-sm font-medium text-slate-700">Street / Road</label>
                <input
                  type="text"
                  value={form.street}
                  onChange={(e) => setForm({ ...form, street: e.target.value })}
                  placeholder="Auto-filled or type manually"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Locality / Area <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={form.locality}
                  onChange={(e) => setForm({ ...form, locality: e.target.value })}
                  placeholder="Auto-filled or type manually"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">Nearby Landmark</label>
                <input
                  type="text"
                  value={form.landmark}
                  onChange={(e) => setForm({ ...form, landmark: e.target.value })}
                  placeholder="e.g., Near Metro Gate 2"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>
          </div>
        )}

        {/* Step 4: Privacy & Submit */}
        {step === 4 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">4. Privacy & Submit</h2>
                <p className="text-xs text-slate-500">
                  Choose whether to report anonymously or share optional contact info.
                </p>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5">
                <input
                  type="checkbox"
                  checked={form.isAnonymous}
                  onChange={(e) => setForm({ ...form, isAnonymous: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <Shield className="h-4 w-4 text-blue-600" />
                <span className="text-sm font-semibold text-slate-800">Report Anonymously</span>
              </label>
            </div>

            {form.isAnonymous ? (
              <div className="mt-4 rounded-xl border border-blue-100 bg-blue-50 p-4 text-xs text-blue-900">
                Anonymous mode enabled. No name or contact details will be collected or stored. You will
                receive a secure Reference ID, Tracking Token, and QR receipt.
              </div>
            ) : (
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    Your Name (optional)
                  </label>
                  <input
                    type="text"
                    value={form.reporterName}
                    onChange={(e) => setForm({ ...form, reporterName: e.target.value })}
                    placeholder="Optional"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    Phone or Email (optional)
                  </label>
                  <input
                    type="text"
                    value={form.reporterContact}
                    onChange={(e) => setForm({ ...form, reporterContact: e.target.value })}
                    placeholder="Optional, for status updates"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
                  />
                </div>
                {(form.reporterName || form.reporterContact) && (
                  <label className="sm:col-span-2 flex items-start gap-2.5 text-xs text-slate-600">
                    <input
                      type="checkbox"
                      checked={form.consentGiven}
                      onChange={(e) => setForm({ ...form, consentGiven: e.target.checked })}
                      className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600"
                    />
                    <span>
                      I consent to FixIt storing my optional contact details solely for administrative
                      updates regarding this issue. My identity will not be shown publicly.
                    </span>
                  </label>
                )}
              </div>
            )}
          </div>
        )}

        {/* Wizard Navigation */}
        <div className="flex items-center justify-between gap-3">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => s - 1)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ChevronLeft className="h-4 w-4" /> Previous
            </button>
          ) : (
            <div />
          )}

          {step < 4 ? (
            <button
              type="button"
              onClick={handleNextStep}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Next Step <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={submitMutation.isPending}
              className="rounded-xl bg-emerald-600 px-8 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
            >
              {submitMutation.isPending ? 'Submitting Report...' : 'Submit Issue Report'}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
