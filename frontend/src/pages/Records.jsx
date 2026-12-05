import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Search, Pencil, Trash2, SlidersHorizontal, FolderKanban } from 'lucide-react';
import api, { resolveAssetUrl } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import EmptyState from '../components/ui/EmptyState';
import Pagination from '../components/ui/Pagination';
import Modal from '../components/ui/Modal';
import { SectionLoader } from '../components/ui/Spinner';
import RecordFormModal from '../components/records/RecordFormModal';
import { formatCurrency, formatDate } from '../lib/format';

const STATUS_FILTERS = ['', 'active', 'pending', 'completed', 'archived'];

export default function Records() {
  const { isAdmin } = useAuth();
  const toast = useToast();

  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [options, setOptions] = useState({ categories: [], statuses: [], priorities: [] });
  const [loading, setLoading] = useState(true);

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState('createdAt');
  const [order, setOrder] = useState('desc');
  const [scope, setScope] = useState(isAdmin ? 'all' : 'mine');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/items', {
        params: {
          page,
          limit: 8,
          search: debouncedSearch || undefined,
          status: status || undefined,
          category: category || undefined,
          sort,
          order,
          scope,
        },
      });
      setItems(res.data.items);
      setPagination(res.data.pagination);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, debouncedSearch, status, category, sort, order, scope]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  useEffect(() => {
    api
      .get('/items/meta/options')
      .then((res) => setOptions(res.data))
      .catch(() => {});
  }, []);

  const categories = useMemo(() => options.categories || [], [options.categories]);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setFormOpen(true);
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeleteLoading(true);
    try {
      await api.delete(`/items/${deleting._id}`);
      toast.success('Record deleted');
      setDeleting(null);
      if (items.length === 1 && page > 1) setPage(page - 1);
      else fetchItems();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900">Records</h2>
          <p className="text-sm text-slate-500">
            {isAdmin
              ? 'All records in the workspace — create, edit and delete.'
              : 'Manage the records you have created.'}
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" /> New record
        </Button>
      </div>

      {/* Toolbar */}
      <div className="card-base p-3.5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title, description or category..."
              className="input-base pl-9"
              aria-label="Search records"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 text-slate-400">
              <SlidersHorizontal className="h-4 w-4" />
            </div>

            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              className="input-base w-auto py-2 text-xs"
              aria-label="Filter by status"
            >
              {STATUS_FILTERS.map((value) => (
                <option key={value || 'all'} value={value}>
                  {value ? value[0].toUpperCase() + value.slice(1) : 'All statuses'}
                </option>
              ))}
            </select>

            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
              className="input-base w-auto py-2 text-xs"
              aria-label="Filter by category"
            >
              <option value="">All categories</option>
              {categories.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>

            <select
              value={`${sort}:${order}`}
              onChange={(e) => {
                const [nextSort, nextOrder] = e.target.value.split(':');
                setSort(nextSort);
                setOrder(nextOrder);
                setPage(1);
              }}
              className="input-base w-auto py-2 text-xs"
              aria-label="Sort records"
            >
              <option value="createdAt:desc">Newest first</option>
              <option value="createdAt:asc">Oldest first</option>
              <option value="title:asc">Title A-Z</option>
              <option value="price:desc">Price high-low</option>
            </select>

            {isAdmin && (
              <div className="flex rounded-lg border border-slate-300 p-0.5 text-xs font-semibold">
                {[
                  { value: 'all', label: 'All' },
                  { value: 'mine', label: 'Mine' },
                ].map((option) => (
                  <button
                    key={option.value}
                    onClick={() => {
                      setScope(option.value);
                      setPage(1);
                    }}
                    className={`rounded-md px-2.5 py-1.5 transition ${
                      scope === option.value
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="card-base overflow-hidden">
        {loading ? (
          <SectionLoader />
        ) : items.length === 0 ? (
          <EmptyState
            icon={FolderKanban}
            title="No records found"
            description={
              search || status || category
                ? 'Try adjusting your search or filters.'
                : 'Create your first record to get started.'
            }
            action={
              <Button variant="outline" size="sm" onClick={openCreate}>
                <Plus className="h-4 w-4" /> New record
              </Button>
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs uppercase tracking-wide text-slate-500">
                    <th className="px-5 py-3 font-semibold">Record</th>
                    <th className="px-4 py-3 font-semibold">Category</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Priority</th>
                    <th className="px-4 py-3 font-semibold">Amount</th>
                    <th className="px-4 py-3 font-semibold">Created</th>
                    <th className="px-4 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((item) => (
                    <tr key={item._id} className="transition hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          {item.image ? (
                            <img
                              src={resolveAssetUrl(item.image)}
                              alt=""
                              className="h-9 w-9 rounded-lg border border-slate-200 object-cover"
                            />
                          ) : (
                            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-xs font-bold text-brand-600">
                              {item.title.slice(0, 1).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="max-w-[240px] truncate font-semibold text-slate-800">
                              {item.title}
                            </p>
                            <p className="max-w-[240px] truncate text-xs text-slate-500">
                              {item.description || 'No description'}
                              {isAdmin && item.owner?.name ? ` · ${item.owner.name}` : ''}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-sm text-slate-600">{item.category}</td>
                      <td className="px-4 py-3.5">
                        <Badge tone={item.status}>{item.status}</Badge>
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge tone={item.priority}>{item.priority}</Badge>
                      </td>
                      <td className="px-4 py-3.5 text-sm font-medium text-slate-700">
                        {formatCurrency(item.price)}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-500">
                        {formatDate(item.createdAt)}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => openEdit(item)}
                            className="rounded-lg p-2 text-slate-400 transition hover:bg-brand-50 hover:text-brand-600"
                            title="Edit record"
                            aria-label={`Edit ${item.title}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => setDeleting(item)}
                            className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                            title="Delete record"
                            aria-label={`Delete ${item.title}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination pagination={pagination} onPageChange={setPage} />
          </>
        )}
      </div>

      <RecordFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        item={editing}
        options={options}
        onSaved={() => {
          if (!editing && page !== 1) setPage(1);
          else fetchItems();
        }}
      />

      <Modal
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title="Delete record"
        size="sm"
      >
        <p className="text-sm text-slate-600">
          Are you sure you want to delete{' '}
          <span className="font-semibold text-slate-900">{deleting?.title}</span>? This action
          cannot be undone.
        </p>
        <div className="mt-5 flex justify-end gap-2.5">
          <Button variant="outline" onClick={() => setDeleting(null)} disabled={deleteLoading}>
            Cancel
          </Button>
          <Button variant="danger" loading={deleteLoading} onClick={confirmDelete}>
            Delete
          </Button>
        </div>
      </Modal>
    </div>
  );
}
