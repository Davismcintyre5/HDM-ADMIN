import { useEffect, useState } from 'react';
import { HiRefresh } from 'react-icons/hi';
import Card from '../../components/tvetgrid/ui/Card';
import Button from '../../components/tvetgrid/ui/Button';
import Select from '../../components/tvetgrid/ui/Select';
import Spinner from '../../components/tvetgrid/ui/Spinner';
import { useToast } from '../../context/tvetgrid/ToastContext';
import { getDashboardChart } from '../../services/tvetgrid/analytics';

const DAY_OPTIONS = [
  { value: '7', label: 'Last 7 days' },
  { value: '30', label: 'Last 30 days' },
  { value: '90', label: 'Last 90 days' },
];

function sum(rows, key) {
  return rows.reduce((total, row) => total + (Number(row[key]) || 0), 0);
}

function DailyTable({ title, rows, valueLabel, valueKey, formatValue = (value) => value.toLocaleString() }) {
  return (
    <Card title={title} padding={false}>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-[var(--bg-tertiary)] text-[var(--text-secondary)] uppercase text-xs">
            <tr>
              <th className="px-4 py-2 text-left font-medium">Date</th>
              <th className="px-4 py-2 text-right font-medium">{valueLabel}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-color)]">
            {rows.map((row) => (
              <tr key={row._id}>
                <td className="px-4 py-2 text-[var(--text-primary)]">{row._id}</td>
                <td className="px-4 py-2 text-right text-[var(--text-primary)]">
                  {formatValue(Number(row[valueKey]) || 0)}
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan="2" className="px-4 py-8 text-center text-[var(--text-muted)]">
                  No activity in this period
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

export default function Analytics() {
  const toast = useToast();
  const [days, setDays] = useState('30');
  const [chart, setChart] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await getDashboardChart(Number(days));
      setChart(res?.data || res);
    } catch (err) {
      toast.error(err.message || 'Failed to load analytics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days]);

  const users = chart?.users || [];
  const payments = chart?.payments || [];

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Analytics</h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            Daily user growth and payment totals
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={days} onChange={(e) => setDays(e.target.value)} options={DAY_OPTIONS} />
          <Button
            variant="outline"
            size="sm"
            icon={<HiRefresh className="w-4 h-4" />}
            onClick={load}
            loading={loading}
          >
            Refresh
          </Button>
        </div>
      </div>

      {loading && !chart ? (
        <div className="flex justify-center py-12">
          <Spinner size="lg" />
        </div>
      ) : chart ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <p className="text-sm text-[var(--text-secondary)]">New users</p>
              <p className="text-3xl font-bold text-[var(--text-primary)] mt-1">
                {sum(users, 'count').toLocaleString()}
              </p>
            </Card>
            <Card>
              <p className="text-sm text-[var(--text-secondary)]">Payment total</p>
              <p className="text-3xl font-bold text-[var(--text-primary)] mt-1">
                {chart.currency || 'KES'} {sum(payments, 'total').toLocaleString()}
              </p>
            </Card>
          </div>
          <DailyTable title="Daily new users" rows={users} valueLabel="Users" valueKey="count" />
          <DailyTable
            title="Daily payments"
            rows={payments}
            valueLabel={`Total (${chart.currency || 'KES'})`}
            valueKey="total"
            formatValue={(value) => value.toLocaleString()}
          />
        </>
      ) : (
        <Card>
          <p className="text-sm text-[var(--text-muted)]">Analytics are unavailable right now.</p>
        </Card>
      )}
    </div>
  );
}
