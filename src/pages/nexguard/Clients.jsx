import { useCallback, useEffect, useMemo, useState } from 'react';
import { deleteUser, getUsers } from '../../services/nexguard/users';
import Card from '../../components/nexguard/ui/Card';
import Table from '../../components/nexguard/ui/Table';
import SearchBar from '../../components/nexguard/ui/SearchBar';
import Badge from '../../components/nexguard/ui/Badge';
import Button from '../../components/nexguard/ui/Button';
import Spinner from '../../components/nexguard/ui/Spinner';
import ConfirmDialog from '../../components/nexguard/ui/ConfirmDialog';
import { formatDate } from '../../utils/nexguard/formatDate';
import { useAuth } from '../../context/nexguard/AuthContext';

export default function Clients() {
  const { admin: currentAdmin } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await getUsers();
      if (!Array.isArray(response)) throw new Error('Unexpected users response');
      setUsers(response);
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const handleDelete = async () => {
    if (!selectedUser) return;
    setDeleting(true);
    setError('');
    try {
      await deleteUser(selectedUser.id);
      setUsers(current => current.filter(user => user.id !== selectedUser.id));
      setSelectedUser(null);
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    } finally {
      setDeleting(false);
    }
  };

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();
    return query
      ? users.filter(user => user.email?.toLowerCase().includes(query) || user.id?.toLowerCase().includes(query))
      : users;
  }, [users, search]);

  const columns = [
    { key: 'email', label: 'Email' },
    {
      key: 'plan_name',
      label: 'Plan',
      render: user => user.plan_name || user.current_plan_name || user.plan?.name || user.current_plan?.name || user.current_plan || 'No plan',
    },
    {
      key: 'subscription_status',
      label: 'Subscription',
      render: user => {
        const status = user.subscription_status || user.current_subscription_status || user.subscription?.status || 'None';
        const variant = status === 'active' ? 'success' : status === 'trial' ? 'info' : 'default';
        return <Badge variant={variant}>{status}</Badge>;
      },
    },
    {
      key: 'is_admin',
      label: 'Role',
      render: user => <Badge variant={user.is_admin ? 'warning' : 'default'}>{user.is_admin ? 'Admin' : 'User'}</Badge>,
    },
    {
      key: 'is_verified',
      label: 'Verified',
      render: user => <Badge variant={user.is_verified ? 'success' : 'warning'}>{user.is_verified ? 'Yes' : 'No'}</Badge>,
    },
    { key: 'created_at', label: 'Created', render: user => formatDate(user.created_at) },
    {
      key: 'actions',
      label: '',
      render: user => user.id === currentAdmin?.id
        ? <Badge>Current account</Badge>
        : <Button size="sm" variant="danger" onClick={() => setSelectedUser(user)}>Delete</Button>,
    },
  ];

  if (loading && users.length === 0) return <div className="flex justify-center py-20"><Spinner size="lg" /></div>;

  return (
    <div>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">Users</h1>
        <SearchBar value={search} onChange={setSearch} placeholder="Search users..." />
      </div>
      {error && (
        <div className="mb-4 flex items-center justify-between rounded-lg bg-red-50 p-3 text-sm text-red-600 dark:bg-red-900/30 dark:text-red-400">
          <span>{error}</span>
          <Button size="sm" variant="secondary" onClick={fetchUsers}>Retry</Button>
        </div>
      )}
      <Card>
        <Table columns={columns} data={filteredUsers} loading={loading} emptyMessage="No users found." />
      </Card>
      <ConfirmDialog
        open={!!selectedUser}
        onClose={() => setSelectedUser(null)}
        onConfirm={handleDelete}
        title="Permanently delete user?"
        message={`This will permanently delete ${selectedUser?.email || 'this user'} and cascade-delete their subscriptions, API keys, and payment records. This action cannot be undone.`}
        confirmLabel="Delete permanently"
        variant="danger"
        loading={deleting}
      />
    </div>
  );
}
