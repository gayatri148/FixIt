import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { api } from '../../lib/api';

export function AdminCategoriesPage() {
  const queryClient = useQueryClient();
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catSeverity, setCatSeverity] = useState('Medium');

  const [selectedCatId, setSelectedCatId] = useState('');
  const [subName, setSubName] = useState('');
  const [subSeverity, setSubSeverity] = useState('Medium');
  const [message, setMessage] = useState('');

  const { data: categories = [] } = useQuery({
    queryKey: ['categories-admin'],
    queryFn: async () => (await api.get('/categories?includeInactive=true')).data.data,
  });

  const createCatMutation = useMutation({
    mutationFn: (payload) => api.post('/categories', payload),
    onSuccess: () => {
      setCatName('');
      setCatDesc('');
      setMessage('Category created successfully.');
      queryClient.invalidateQueries({ queryKey: ['categories-admin'] });
      queryClient.invalidateQueries({ queryKey: ['categories'] });
    },
    onError: (err) => setMessage(err.response?.data?.message || 'Error creating category.'),
  });

  const addSubMutation = useMutation({
    mutationFn: ({ id, payload }) => api.post(`/categories/${id}/subcategories`, payload),
    onSuccess: () => {
      setSubName('');
      setMessage('Subcategory added successfully.');
      queryClient.invalidateQueries({ queryKey: ['categories-admin'] });
      queryClient.invalidateQueries({ queryKey: ['categories'] });
    },
    onError: (err) => setMessage(err.response?.data?.message || 'Error adding subcategory.'),
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Manage Issue Classifications</h1>
        <p className="mt-1 text-sm text-slate-600">
          Dynamically add categories and subcategories without modifying application code.
        </p>
      </div>

      {message && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">
          {message}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Create Category */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-bold text-slate-900">Add New Category</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createCatMutation.mutate({
                name: catName,
                description: catDesc,
                defaultSeverity: catSeverity,
              });
            }}
            className="mt-4 space-y-3"
          >
            <input
              type="text"
              required
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="Category Name"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
            <input
              type="text"
              value={catDesc}
              onChange={(e) => setCatDesc(e.target.value)}
              placeholder="Short description"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
            <select
              value={catSeverity}
              onChange={(e) => setCatSeverity(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            >
              <option value="Low">Default Severity: Low</option>
              <option value="Medium">Default Severity: Medium</option>
              <option value="High">Default Severity: High</option>
              <option value="Critical">Default Severity: Critical</option>
            </select>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white"
            >
              <Plus className="h-4 w-4" /> Create Category
            </button>
          </form>
        </div>

        {/* Add Subcategory */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-bold text-slate-900">Add Subcategory</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!selectedCatId) return;
              addSubMutation.mutate({
                id: selectedCatId,
                payload: { name: subName, defaultSeverity: subSeverity },
              });
            }}
            className="mt-4 space-y-3"
          >
            <select
              required
              value={selectedCatId}
              onChange={(e) => setSelectedCatId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            >
              <option value="">Select parent category...</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              value={subName}
              onChange={(e) => setSubName(e.target.value)}
              placeholder="Subcategory Name"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
            <select
              value={subSeverity}
              onChange={(e) => setSubSeverity(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            >
              <option value="Low">Severity: Low</option>
              <option value="Medium">Severity: Medium</option>
              <option value="High">Severity: High</option>
              <option value="Critical">Severity: Critical</option>
            </select>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white"
            >
              <Plus className="h-4 w-4" /> Add Subcategory
            </button>
          </form>
        </div>
      </div>

      {/* Existing Categories List */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((cat) => (
          <div key={cat._id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="font-bold text-slate-900">{cat.name}</h3>
            <p className="mt-1 text-xs text-slate-500">{cat.description}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {(cat.subcategories || []).map((s) => (
                <span
                  key={s._id || s.slug}
                  className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-700"
                >
                  {s.name}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
