import { useCallback, useEffect, useState } from 'react';
import { Search, ShieldCheck, Trash2, Users as UsersIcon } from 'lucide-react';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import Modal from '../../components/ui/Modal';
import Pagination from '../../components/ui/Pagination';
import { ListSkeleton } from '../../components/ui/Skeleton';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { userApi } from '../../lib/services';
import { ROLES } from '../../lib/constants';
import { formatDate, initials } from '../../lib/format';

const PAGE_SIZE = 8;

export default function Users() {
  const { user: currentUser } = useAuth();
  const toast = useToast();

  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState('');
  const [deleting, setDeleting] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [search]);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await userApi.list({
        page,
        limit: PAGE_SIZE,
        ...(debouncedSearch && { search: debouncedSearch }),
        ...(roleFilter && { role: roleFilter }),
      });
      setUsers(data.items || []);
      setPagination(data.pagination || null);
    } catch (err) {
      setError(err.message || 'Could not load users');
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, roleFilter]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const updateUser = async (target, payload, message) => {
    setBusyId(target._id);
    try {
      const updated = await userApi.update(target._id, payload);
      setUsers((prev) => prev.map((item) => (item._id === target._id ? updated : item)));
      toast.success(message);
    } catch (err) {
      toast.error(err.message || 'Could not update this user');
    } finally {
      setBusyId('');
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeleteLoading(true);
    try {
      await userApi.remove(deleting._id);
      toast.success('User removed');
      setDeleting(null);
      if (users.length === 1 && page > 1) setPage(page - 1);
      else loadUsers();
    } catch (err) {
      toast.error(err.message || 'Could not delete this user');
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-bold text-slate-900">Users</h2>
          <p className="text-sm text-slate-500">
            Manage account roles and access.{' '}
            {pagination ? `${pagination.total} account${pagination.total === 1 ? '' : 's'}` : ''}
          </p>
        </div>
        <div className="flex items-center gap-2 self-start rounded-lg border border-violet-200 bg-violet-50 px-3 py-2 text-xs font-semibold text-violet-700">
          <ShieldCheck className="h-4 w-4" />
          Admin area
        </div>
      </div>

      <div className="card-base flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name or email…"
            className="input-base pl-9"
            aria-label="Search users"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(event) => {
            setRoleFilter(event.target.value);
            setPage(1);
          }}
          className="input-base sm:w-44"
          aria-label="Filter by role"
        >
          <option value="">All roles</option>
          {ROLES.map((role) => (
            <option key={role.value} value={role.value}>
              {role.label}
            </option>
          ))}
        </select>
      </div>

      <div className="card-base overflow-hidden">
        {loading ? (
          <ListSkeleton rows={5} />
        ) : error ? (
          <div role="alert" className="px-5 py-6 text-sm text-rose-700">
            {error}{' '}
            <button type="button" onClick={loadUsers} className="font-semibold underline">
              Retry
            </button>
          </div>
        ) : users.length === 0 ? (
          <EmptyState
            icon={UsersIcon}
            title="No users found"
            description="Try a different search term or role filter."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs uppercase tracking-wide text-slate-500">
                    <th scope="col" className="px-5 py-3 font-semibold">User</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Role</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Joined</th>
                    <th scope="col" className="px-4 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((item) => {
                    const isSelf = item._id === currentUser?._id;
                    return (
                      <tr key={item._id} className="transition hover:bg-slate-50/70">
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">
                              {initials(item.name)}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-slate-800">
                                {item.name}
                                {isSelf && (
                                  <span className="ml-1.5 text-xs font-normal text-slate-400">(you)</span>
                                )}
                              </p>
                              <p className="truncate text-xs text-slate-500">{item.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <select
                            value={item.role}
                            disabled={isSelf || busyId === item._id}
                            onChange={(event) =>
                              updateUser(item, { role: event.target.value }, 'Role updated')
                            }
                            className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-medium text-slate-700 focus:border-brand-500 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400"
                            aria-label={`Role for ${item.name}`}
                          >
                            {ROLES.map((role) => (
                              <option key={role.value} value={role.value}>
                                {role.label}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-3.5">
                          <button
                            type="button"
                            disabled={isSelf || busyId === item._id}
                            onClick={() =>
                              updateUser(
                                item,
                                { isActive: !item.isActive },
                                item.isActive ? 'User deactivated' : 'User activated'
                              )
                            }
                            className="disabled:cursor-not-allowed disabled:opacity-60"
                            title={item.isActive ? 'Click to deactivate' : 'Click to activate'}
                          >
                            <Badge tone={item.isActive ? 'active' : 'inactive'}>
                              {item.isActive ? 'Active' : 'Inactive'}
                            </Badge>
                          </button>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-500">
                          {formatDate(item.createdAt)}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex justify-end">
                            <button
                              type="button"
                              onClick={() => setDeleting(item)}
                              disabled={isSelf}
                              className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-40"
                              aria-label={`Delete ${item.name}`}
                              title="Delete user"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {pagination && pagination.pages > 1 && (
              <Pagination pagination={pagination} onPageChange={setPage} />
            )}
          </>
        )}
      </div>

      <Modal
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title="Delete user"
        size="sm"
      >
        <p className="text-sm text-slate-600">
          Delete <span className="font-semibold text-slate-900">{deleting?.name}</span>? Their account
          record is removed. This cannot be undone.
        </p>
        <div className="mt-5 flex justify-end gap-2.5">
          <Button variant="outline" onClick={() => setDeleting(null)} disabled={deleteLoading}>
            Cancel
          </Button>
          <Button variant="danger" loading={deleteLoading} onClick={confirmDelete}>
            Delete user
          </Button>
        </div>
      </Modal>
    </div>
  );
}
