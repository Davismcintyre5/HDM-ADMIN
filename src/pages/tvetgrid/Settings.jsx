import { useEffect, useState } from 'react';
import { HiSave } from 'react-icons/hi';
import Card from '../../components/tvetgrid/ui/Card';
import Button from '../../components/tvetgrid/ui/Button';
import Input from '../../components/tvetgrid/ui/Input';
import Select from '../../components/tvetgrid/ui/Select';
import Toggle from '../../components/tvetgrid/ui/Toggle';
import Spinner from '../../components/tvetgrid/ui/Spinner';
import { useToast } from '../../context/tvetgrid/ToastContext';
import { getSettings, updateSettings } from '../../services/tvetgrid/settings';

export default function Settings() {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState({
    site_name: 'TvetGrid',
    logo_url: '',
    support_email: '',
    support_phone: '',
    support_whatsapp: '',
    support_hours: '',
    api_url: '',
    app_url: '',
    admin_url: '',
    timezone: 'Africa/Nairobi',
    summary_enabled: true,
    summary_format: 'both',
    summary_keep_transcript: false,
    summary_retention_days: 90,
    sa_base_url: '',
    sa_api_key: '',
    sa_stt_enabled: true,
    sa_tts_enabled: true,
    sa_language: 'en',
    sa_stt_model: 'nova-2',
    sa_tts_voice: '',
  });

  useEffect(() => {
    let cancelled = false;
    getSettings()
      .then((res) => {
        if (cancelled) return;
        const payload = res?.data || res;
        const settings = payload?.settings || payload || {};
        setDraft((current) => ({
          ...current,
          site_name: settings.app?.name ?? settings.site_name ?? current.site_name,
          logo_url: settings.app?.logoUrl ?? settings.logo_url ?? '',
          support_email: settings.support?.email ?? settings.support_email ?? '',
          support_phone: settings.support?.phone ?? '',
          support_whatsapp: settings.support?.whatsapp ?? '',
          support_hours: settings.support?.hours ?? '',
          api_url: settings.app?.apiUrl ?? '',
          app_url: settings.app?.url ?? settings.app_url ?? '',
          admin_url: settings.app?.adminUrl ?? settings.admin_url ?? '',
          timezone: settings.app?.timezone ?? 'Africa/Nairobi',
          summary_enabled: settings.summary?.enabled ?? settings.summary_enabled ?? true,
          summary_format: settings.summary?.format ?? settings.summary_format ?? 'both',
          summary_keep_transcript: settings.summary?.keepTranscript ?? settings.summary_keep_transcript ?? false,
          summary_retention_days: settings.summary?.retentionDays ?? settings.summary_retention_days ?? 90,
          sa_base_url: settings.hdmSmartAssistant?.baseUrl ?? '',
          sa_api_key: settings.hdmSmartAssistant?.apiKey ?? '',
          sa_stt_enabled: settings.hdmSmartAssistant?.sttEnabled ?? true,
          sa_tts_enabled: settings.hdmSmartAssistant?.ttsEnabled ?? true,
          sa_language: settings.hdmSmartAssistant?.language ?? 'en',
          sa_stt_model: settings.hdmSmartAssistant?.sttModel ?? 'nova-2',
          sa_tts_voice: settings.hdmSmartAssistant?.ttsVoice ?? '',
        }));
      })
      .catch((err) => toast.error(err.message || 'Failed to load settings'))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [toast]);

  const patch = (key, value) => setDraft((current) => ({ ...current, [key]: value }));

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateSettings({
        app: {
          name: draft.site_name,
          logoUrl: draft.logo_url,
          apiUrl: draft.api_url,
          url: draft.app_url,
          adminUrl: draft.admin_url,
          timezone: draft.timezone,
        },
        support: {
          email: draft.support_email,
          phone: draft.support_phone,
          whatsapp: draft.support_whatsapp,
          hours: draft.support_hours,
        },
        summary: {
          enabled: !!draft.summary_enabled,
          format: draft.summary_format,
          keepTranscript: !!draft.summary_keep_transcript,
          retentionDays: Number(draft.summary_retention_days),
        },
        hdmSmartAssistant: {
          baseUrl: draft.sa_base_url,
          apiKey: draft.sa_api_key,
          sttEnabled: !!draft.sa_stt_enabled,
          ttsEnabled: !!draft.sa_tts_enabled,
          language: draft.sa_language,
          sttModel: draft.sa_stt_model,
          ttsVoice: draft.sa_tts_voice,
        },
      });
      toast.success('Settings saved');
    } catch (err) {
      toast.error(err.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Settings</h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">Platform branding and behavior</p>
        </div>
        <Button icon={<HiSave className="w-4 h-4" />} onClick={handleSave} loading={saving}>
          Save changes
        </Button>
      </div>

      <Card title="Branding">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input label="Site name" value={draft.site_name || ''} onChange={(e) => patch('site_name', e.target.value)} />
          <Input label="Logo URL" value={draft.logo_url || ''} onChange={(e) => patch('logo_url', e.target.value)} />
        </div>
        {draft.logo_url && (
          <img src={draft.logo_url} alt="Logo preview" className="mt-4 h-12 max-w-[160px] object-contain" onError={(e) => { e.target.style.display = 'none'; }} />
        )}
      </Card>

      <Card title="Platform URLs">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input label="Support email" type="email" value={draft.support_email || ''} onChange={(e) => patch('support_email', e.target.value)} />
          <Input label="Support phone" value={draft.support_phone || ''} onChange={(e) => patch('support_phone', e.target.value)} />
          <Input label="Support WhatsApp" value={draft.support_whatsapp || ''} onChange={(e) => patch('support_whatsapp', e.target.value)} />
          <Input label="Support hours" value={draft.support_hours || ''} onChange={(e) => patch('support_hours', e.target.value)} />
          <Input label="API URL" value={draft.api_url || ''} onChange={(e) => patch('api_url', e.target.value)} />
          <Input label="App URL" value={draft.app_url || ''} onChange={(e) => patch('app_url', e.target.value)} />
          <Input label="Admin URL" value={draft.admin_url || ''} onChange={(e) => patch('admin_url', e.target.value)} />
          <Input label="Timezone" value={draft.timezone || ''} onChange={(e) => patch('timezone', e.target.value)} />
        </div>
      </Card>

      <Card title="AI summaries">
        <div className="space-y-3">
          <Toggle label="Summary enabled" checked={draft.summary_enabled !== false} onChange={(value) => patch('summary_enabled', value)} />
          <Select
            label="Summary format"
            value={draft.summary_format || 'both'}
            onChange={(e) => patch('summary_format', e.target.value)}
            options={[
              { value: 'txt', label: 'Text' },
              { value: 'pdf', label: 'PDF' },
              { value: 'both', label: 'Text and PDF' },
            ]}
          />
          <Toggle label="Keep transcript" checked={!!draft.summary_keep_transcript} onChange={(value) => patch('summary_keep_transcript', value)} />
          <Input label="Retention days" type="number" value={draft.summary_retention_days ?? 90} onChange={(e) => patch('summary_retention_days', e.target.value)} />
        </div>
      </Card>

      <Card title="HDM Assistant">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input label="Base URL" value={draft.sa_base_url || ''} onChange={(e) => patch('sa_base_url', e.target.value)} />
          <Input label="API key" type="password" value={draft.sa_api_key || ''} onChange={(e) => patch('sa_api_key', e.target.value)} />
          <Input label="Language" value={draft.sa_language || ''} onChange={(e) => patch('sa_language', e.target.value)} />
          <Input label="STT model" value={draft.sa_stt_model || ''} onChange={(e) => patch('sa_stt_model', e.target.value)} />
          <Input label="TTS voice" value={draft.sa_tts_voice || ''} onChange={(e) => patch('sa_tts_voice', e.target.value)} />
        </div>
        <div className="mt-4 space-y-3">
          <Toggle label="STT enabled" checked={draft.sa_stt_enabled !== false} onChange={(value) => patch('sa_stt_enabled', value)} />
          <Toggle label="TTS enabled" checked={draft.sa_tts_enabled !== false} onChange={(value) => patch('sa_tts_enabled', value)} />
        </div>
      </Card>
    </div>
  );
}
