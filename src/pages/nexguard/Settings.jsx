import { useCallback, useEffect, useState } from 'react';
import { getSettings, updateSettings } from '../../services/nexguard/settings';
import Spinner from '../../components/nexguard/ui/Spinner';
import Button from '../../components/nexguard/ui/Button';
import GeneralSettings from './settings/GeneralSettings';
import DownloadsSettings from './settings/DownloadsSettings';

const TABS = [
  { id: 'system', label: 'System' },
  { id: 'trial', label: 'Trial' },
  { id: 'billing', label: 'Billing & Gateways' },
  { id: 'downloads', label: 'Downloads' },
];

export default function Settings() {
  const [settings, setSettings] = useState({});
  const [activeTab, setActiveTab] = useState('system');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchSettings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await getSettings();
      const data = response?.data || response;
      if (!data || typeof data !== 'object' || Array.isArray(data)) {
        throw new Error('Unexpected settings response');
      }
      setSettings(data);
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchSettings(); }, [fetchSettings]);

  const handleSave = async updatedSettings => {
    setSaving(true);
    setError('');
    setSuccess('');
    const payload = {
      app_name: settings.app_name ?? 'NexGuard',
      tagline: settings.tagline ?? '',
      support_email: settings.support_email ?? '',
      support_phone: settings.support_phone ?? '',
      contact_email: settings.contact_email ?? '',
      trial_length_days: Number(settings.trial_length_days ?? 14),
      stripe_enabled: settings.stripe_enabled ?? false,
      mpesa_enabled: settings.mpesa_enabled ?? false,
      default_currency: settings.default_currency ?? 'USD',
      usd_to_kes: Number(settings.usd_to_kes ?? 130.07),
      ...updatedSettings,
    };
    try {
      await updateSettings(payload);
      setSettings(previous => ({ ...previous, ...payload }));
      setSuccess('Settings saved.');
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading && Object.keys(settings).length === 0) {
    return <div className="flex justify-center py-20"><Spinner size="lg" /></div>;
  }

  return (
    <div className="max-w-4xl">
      <h1 className="mb-6 text-2xl font-bold text-[var(--text-primary)]">Settings</h1>
      {error && (
        <div className="mb-4 flex items-center justify-between rounded-lg bg-red-50 p-3 text-sm text-red-600 dark:bg-red-900/30 dark:text-red-400">
          <span>{error}</span>
          <Button size="sm" variant="secondary" onClick={fetchSettings}>Retry</Button>
        </div>
      )}
      {success && (
        <div className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-600 dark:bg-green-900/30 dark:text-green-400">
          {success}
        </div>
      )}
      <div className="mb-6 flex gap-1 overflow-x-auto border-b border-[var(--border-color)]">
        {TABS.map(tab => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
              activeTab === tab.id
                ? 'border-teal-600 text-teal-600 dark:text-teal-400'
                : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>
      {activeTab === 'downloads' ? (
        <DownloadsSettings />
      ) : (
        <GeneralSettings
          tab={activeTab}
          settings={settings}
          setSettings={setSettings}
          onSave={handleSave}
          saving={saving}
        />
      )}
    </div>
  );
}
