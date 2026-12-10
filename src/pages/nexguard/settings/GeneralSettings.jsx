import Card from '../../../components/nexguard/ui/Card';
import Input from '../../../components/nexguard/ui/Input';
import Toggle from '../../../components/nexguard/ui/Toggle';
import Button from '../../../components/nexguard/ui/Button';

export default function GeneralSettings({ tab, settings, setSettings, onSave, saving }) {
  const getVal = (key, fallback = '') => settings[key] ?? fallback;

  const handleSave = () => {
    if (tab === 'trial') onSave({ trial_length_days: Number(settings.trial_length_days ?? 14) });
    else if (tab === 'billing') {
      onSave({
        stripe_enabled: settings.stripe_enabled ?? false,
        mpesa_enabled: settings.mpesa_enabled ?? false,
        default_currency: settings.default_currency ?? 'USD',
        usd_to_kes: Number(settings.usd_to_kes ?? 130.07),
      });
    } else {
      onSave({
        app_name: settings.app_name ?? 'NexGuard',
        tagline: settings.tagline ?? '',
        support_email: settings.support_email ?? '',
        support_phone: settings.support_phone ?? '',
        contact_email: settings.contact_email ?? '',
      });
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      {tab === 'system' && (
        <>
          <Card>
            <h2 className="mb-4 font-semibold text-[var(--text-primary)]">App Identity</h2>
            <div className="space-y-4">
              <Input
                label="App Name"
                value={getVal('app_name', 'NexGuard')}
                onChange={event => setSettings(previous => ({ ...previous, app_name: event.target.value }))}
                required
              />
              <Input
                label="Tagline"
                value={getVal('tagline')}
                onChange={event => setSettings(previous => ({ ...previous, tagline: event.target.value }))}
              />
            </div>
          </Card>
          <Card>
            <h2 className="mb-4 font-semibold text-[var(--text-primary)]">Contact</h2>
            <div className="space-y-4">
              <Input
                label="Support Email"
                type="email"
                value={getVal('support_email')}
                onChange={event => setSettings(previous => ({ ...previous, support_email: event.target.value }))}
              />
              <Input
                label="Support Phone"
                value={getVal('support_phone')}
                onChange={event => setSettings(previous => ({ ...previous, support_phone: event.target.value }))}
              />
              <Input
                label="Contact Email"
                type="email"
                value={getVal('contact_email')}
                onChange={event => setSettings(previous => ({ ...previous, contact_email: event.target.value }))}
              />
            </div>
          </Card>
        </>
      )}
      {tab === 'trial' && (
        <Card>
          <h2 className="mb-4 font-semibold text-[var(--text-primary)]">Free Trial</h2>
          <Input
            label="Trial Length (days)"
            type="number"
            min="0"
            step="1"
            required
            value={getVal('trial_length_days', 14)}
            onChange={event => setSettings(previous => ({ ...previous, trial_length_days: Number(event.target.value) }))}
          />
        </Card>
      )}
      {tab === 'billing' && (
        <Card>
          <h2 className="mb-4 font-semibold text-[var(--text-primary)]">Payment Gateways</h2>
          <div className="space-y-2">
            <Toggle
              label="Stripe"
              description="Enable or disable card payments."
              checked={getVal('stripe_enabled', false) === true}
              onChange={value => setSettings(previous => ({ ...previous, stripe_enabled: value }))}
            />
            <Toggle
              label="M-Pesa"
              description="Enable or disable mobile money payments."
              checked={getVal('mpesa_enabled', false) === true}
              onChange={value => setSettings(previous => ({ ...previous, mpesa_enabled: value }))}
            />
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-[var(--text-secondary)]">
              Default currency
              <select
                className="mt-1 w-full rounded-lg border border-[var(--border-color)] bg-[var(--input-bg)] px-3 py-2 text-[var(--text-primary)]"
                value={getVal('default_currency', 'USD')}
                onChange={event => setSettings(previous => ({ ...previous, default_currency: event.target.value }))}
              >
                <option value="USD">USD — US Dollar</option>
                <option value="KES">KES — Kenyan Shilling</option>
              </select>
            </label>
            <Input
              label="KES per USD"
              type="number"
              min="0.0001"
              step="0.0001"
              required
              value={getVal('usd_to_kes', 130.07)}
              onChange={event => setSettings(previous => ({ ...previous, usd_to_kes: event.target.value }))}
            />
          </div>
          <p className="mt-3 text-xs text-[var(--text-secondary)]">
            Plan prices are stored in USD. M-Pesa charges the converted amount rounded to the nearest whole KSh.
          </p>
        </Card>
      )}

      <div className="flex justify-end">
        <Button onClick={handleSave} loading={saving} size="lg">
          Save {tab === 'system' ? 'System' : tab === 'trial' ? 'Trial' : 'Billing'}
        </Button>
      </div>
    </div>
  );
}