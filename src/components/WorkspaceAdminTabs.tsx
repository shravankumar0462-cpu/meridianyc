import { useEffect, useState } from 'react';
import {
  Play,
  Plus,
  Trash2,
  Loader2,
  Download,
  Check,
  Power,
} from 'lucide-react';
import { ALL_VENTURES, DIVISIONS } from '../data/ventures';
import {
  SAAS_PLANS,
  AUTOMATION_TRIGGER_LABELS,
  computePlanPriceDisplay,
  sanitizeOrgSlug,
  validateAutomationInput,
  type BillingCycle,
  type PlanTierId,
} from '../utils/saas';
import type {
  StoredActivityEvent,
  StoredAutomation,
  StoredWorkspaceSettings,
} from '../lib/firebase';

interface AutomationsTabProps {
  automations: StoredAutomation[];
  onCreate: (rule: Omit<StoredAutomation, 'id' | 'runCount' | 'lastOutput'>) => Promise<void>;
  onToggle: (id: string, enabled: boolean) => Promise<void>;
  onRun: (rule: StoredAutomation) => Promise<void>;
  onDelete: (rule: StoredAutomation) => void;
  runningId: string | null;
}

export function AutomationsTab({
  automations,
  onCreate,
  onToggle,
  onRun,
  onDelete,
  runningId,
}: AutomationsTabProps) {
  const [name, setName] = useState('');
  const [triggerType, setTriggerType] = useState<StoredAutomation['triggerType']>('deal-stage');
  const [ventureNumber, setVentureNumber] = useState(1);
  const [actionPrompt, setActionPrompt] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleCreate = async () => {
    const check = validateAutomationInput({ name, actionPrompt, ventureNumber });
    if (!check.ok) {
      setFormError(check.error);
      return;
    }
    setFormError(null);
    setSaving(true);
    try {
      await onCreate({
        name: name.trim(),
        triggerType,
        actionPrompt: actionPrompt.trim(),
        ventureNumber,
        enabled: true,
      });
      setName('');
      setActionPrompt('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-4 rounded-xl border border-[#DCE2DC] bg-white p-6 space-y-4">
        <h2 className="text-base font-semibold text-[#172321]">New Workflow Rule</h2>
        <p className="text-xs text-[#43504C]">
          Save recurring memo prompts, compliance checks, and deal prep briefs across any track.
        </p>

        <label className="block text-xs font-medium text-[#364440]">
          Rule Name
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enterprise Deal Compliance Brief"
            className="mt-1 w-full rounded-lg border border-[#C6CFC7] bg-white px-3 py-2 text-sm text-[#172321] focus:border-[#24786A] focus:outline-none"
          />
        </label>

        <label className="block text-xs font-medium text-[#364440]">
          Trigger
          <select
            value={triggerType}
            onChange={(e) => setTriggerType(e.target.value as StoredAutomation['triggerType'])}
            className="mt-1 w-full rounded-lg border border-[#C6CFC7] bg-white px-3 py-2 text-xs text-[#172321] focus:border-[#24786A] focus:outline-none"
          >
            {Object.entries(AUTOMATION_TRIGGER_LABELS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-xs font-medium text-[#364440]">
          Target Track
          <select
            value={ventureNumber}
            onChange={(e) => setVentureNumber(Number(e.target.value))}
            className="mt-1 w-full rounded-lg border border-[#C6CFC7] bg-white px-3 py-2 text-xs text-[#172321] focus:border-[#24786A] focus:outline-none"
          >
            {ALL_VENTURES.map((v) => (
              <option key={v.number} value={v.number}>
                {String(v.number).padStart(2, '0')} · {v.title}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-xs font-medium text-[#364440]">
          Action Prompt
          <textarea
            value={actionPrompt}
            onChange={(e) => setActionPrompt(e.target.value)}
            rows={3}
            placeholder="Summarize top 3 regulatory risks and required SOC2 controls before negotiation…"
            className="mt-1 w-full rounded-lg border border-[#C6CFC7] bg-white px-3 py-2 text-xs text-[#172321] focus:border-[#24786A] focus:outline-none"
          />
        </label>

        {formError && (
          <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            {formError}
          </p>
        )}

        <button
          type="button"
          disabled={saving}
          onClick={() => void handleCreate()}
          className="w-full h-10 rounded-lg bg-[#24786A] hover:bg-[#1C6055] disabled:opacity-45 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
        >
          {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
          Save Rule
        </button>
      </div>

      <div className="lg:col-span-8 rounded-xl border border-[#DCE2DC] bg-white p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#172321]">Saved Rules</h2>
          <span className="text-xs font-mono text-[#68736F] tabular-nums">
            {automations.filter((a) => a.enabled).length} enabled / {automations.length} total
          </span>
        </div>

        {automations.length === 0 ? (
          <div className="py-12 text-center text-sm text-[#68736F]">
            No workflow rules yet. Create a rule to generate recurring briefs on demand.
          </div>
        ) : (
          <div className="divide-y divide-[#EAECE5]">
            {automations.map((rule) => {
              const isRunning = runningId === rule.id;
              return (
                <div key={rule.id} className="py-5 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="text-xs font-medium text-[#24786A]">
                        {AUTOMATION_TRIGGER_LABELS[rule.triggerType]} · Track #
                        {String(rule.ventureNumber).padStart(2, '0')} ·{' '}
                        <span className={rule.enabled ? 'text-emerald-700' : 'text-[#68736F]'}>
                          {rule.enabled ? 'Enabled' : 'Paused'}
                        </span>
                      </div>
                      <div className="text-sm font-semibold text-[#172321]">{rule.name}</div>
                      <p className="text-xs text-[#43504C] leading-relaxed">{rule.actionPrompt}</p>
                      <div className="text-[11px] font-mono text-[#68736F] tabular-nums">
                        Executed {rule.runCount} {rule.runCount === 1 ? 'time' : 'times'}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={isRunning}
                        onClick={() => void onRun(rule)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#24786A] hover:bg-[#1C6055] disabled:opacity-50 text-xs font-medium text-white whitespace-nowrap"
                      >
                        {isRunning ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Play className="w-3 h-3" />
                        )}
                        {isRunning ? 'Running…' : 'Run Now'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void onToggle(rule.id, !rule.enabled)}
                        aria-label={rule.enabled ? `Pause ${rule.name}` : `Enable ${rule.name}`}
                        className="p-1.5 rounded-lg border border-[#C6CFC7] text-[#43504C] hover:text-[#172321] hover:bg-[#EAECE5]"
                      >
                        <Power className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(rule)}
                        aria-label={`Delete ${rule.name}`}
                        className="p-1.5 rounded-lg border border-[#C6CFC7] text-[#43504C] hover:text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {rule.lastOutput && (
                    <div className="rounded-lg border border-[#DCE2DC] bg-[#F2F3ED] p-3.5 text-xs text-[#364440] whitespace-pre-wrap leading-relaxed">
                      <div className="text-[11px] font-medium text-[#68736F] mb-1.5">
                        Latest run output
                      </div>
                      {rule.lastOutput}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

interface ActivityTabProps {
  events: StoredActivityEvent[];
  onDelete: (event: StoredActivityEvent) => void;
}

export function ActivityTab({ events, onDelete }: ActivityTabProps) {
  const [areaFilter, setAreaFilter] = useState<StoredActivityEvent['area'] | 'all'>('all');
  const filtered = areaFilter === 'all' ? events : events.filter((e) => e.area === areaFilter);

  return (
    <div className="rounded-xl border border-[#DCE2DC] bg-white p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-[#172321]">Activity Log</h2>
          <p className="text-xs text-[#43504C] mt-0.5">
            History of portfolio edits, CRM updates, linked forms, and workflow runs.
          </p>
        </div>

        <select
          value={areaFilter}
          onChange={(e) => setAreaFilter(e.target.value as StoredActivityEvent['area'] | 'all')}
          aria-label="Filter activity by area"
          className="rounded-lg border border-[#C6CFC7] bg-white px-3 py-1.5 text-xs text-[#172321]"
        >
          <option value="all">All Areas</option>
          <option value="ventures">Startup Tracks</option>
          <option value="forms">Google Forms</option>
          <option value="crm">CRM Deals</option>
          <option value="decisions">Decisions</option>
          <option value="automations">Automations</option>
          <option value="settings">Settings</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="py-12 text-center text-sm text-[#68736F]">
          No activity recorded yet for this filter.
        </div>
      ) : (
        <div className="divide-y divide-[#EAECE5]">
          {filtered.map((ev) => (
            <div key={ev.id} className="py-3.5 flex items-start justify-between gap-4">
              <div className="space-y-0.5 min-w-0">
                <div className="text-xs font-medium text-[#24786A] capitalize">
                  {ev.area} ·{' '}
                  <span className="font-mono font-normal text-[#68736F]">
                    {ev.createdAtMs > 0 ? new Date(ev.createdAtMs).toLocaleString() : 'Just now'}
                  </span>
                </div>
                <div className="text-sm font-medium text-[#172321]">{ev.action}</div>
                <p className="text-xs text-[#43504C] break-words">{ev.detail}</p>
              </div>
              <button
                type="button"
                onClick={() => onDelete(ev)}
                aria-label={`Remove activity ${ev.action}`}
                className="p-1.5 rounded-lg border border-[#DCE2DC] text-[#68736F] hover:text-red-700 hover:bg-red-50 shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

interface OrgSettingsTabProps {
  settings: StoredWorkspaceSettings;
  onSave: (next: StoredWorkspaceSettings) => Promise<void>;
  onExportBackup: () => void;
}

export function OrgSettingsTab({ settings, onSave, onExportBackup }: OrgSettingsTabProps) {
  const [orgName, setOrgName] = useState(settings.orgName);
  const [orgSlug, setOrgSlug] = useState(settings.orgSlug);
  const [planTier, setPlanTier] = useState<PlanTierId>(
    settings.planTier === 'free' ? 'starter' : settings.planTier
  );
  const [billingCycle, setBillingCycle] = useState<BillingCycle>(settings.billingCycle);
  const [seatCount, setSeatCount] = useState(settings.seatCount);
  const [defaultModel, setDefaultModel] = useState<StoredWorkspaceSettings['defaultModel']>(
    settings.defaultModel
  );
  const [focusDivision, setFocusDivision] = useState(settings.focusDivision);
  const [saving, setSaving] = useState(false);
  const [savedOk, setSavedOk] = useState(false);

  // Sync local form state whenever parent loads saved settings or applies a plan selected on Overview
  useEffect(() => {
    setOrgName(settings.orgName);
    setOrgSlug(settings.orgSlug);
    setPlanTier(settings.planTier === 'free' ? 'starter' : settings.planTier);
    setBillingCycle(settings.billingCycle);
    setSeatCount(settings.seatCount);
    setDefaultModel(settings.defaultModel);
    setFocusDivision(settings.focusDivision);
  }, [settings]);

  const handleSave = async () => {
    setSaving(true);
    setSavedOk(false);
    try {
      const cleaned = sanitizeOrgSlug(orgSlug || orgName);
      setOrgSlug(cleaned);
      await onSave({
        orgName: orgName.trim() || 'Meridian Workspace',
        orgSlug: cleaned,
        planTier,
        billingCycle,
        seatCount: Math.max(1, Math.min(5000, Number(seatCount) || 1)),
        defaultModel,
        focusDivision,
      });
      setSavedOk(true);
      window.setTimeout(() => setSavedOk(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 rounded-xl border border-[#DCE2DC] bg-white p-6 space-y-4">
          <h2 className="text-base font-semibold text-[#172321]">Organization Profile</h2>
          <label className="block text-xs font-medium text-[#364440]">
            Organization Name
            <input
              type="text"
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#C6CFC7] bg-white px-3 py-2 text-sm text-[#172321] focus:border-[#24786A] focus:outline-none"
            />
          </label>
          <label className="block text-xs font-medium text-[#364440]">
            Workspace URL Slug
            <input
              type="text"
              value={orgSlug}
              onChange={(e) => setOrgSlug(e.target.value)}
              onBlur={() => setOrgSlug(sanitizeOrgSlug(orgSlug || orgName))}
              className="mt-1 w-full rounded-lg border border-[#C6CFC7] bg-white px-3 py-2 text-sm font-mono text-[#172321] focus:border-[#24786A] focus:outline-none"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-medium text-[#364440]">
              Planned Seats
              <input
                type="number"
                min={1}
                max={5000}
                value={seatCount}
                onChange={(e) => setSeatCount(Math.max(1, Number(e.target.value) || 1))}
                className="mt-1 w-full rounded-lg border border-[#C6CFC7] bg-white px-3 py-2 text-sm font-mono text-[#172321]"
              />
            </label>
            <label className="block text-xs font-medium text-[#364440]">
              Default Advisor Mode
              <select
                value={defaultModel}
                onChange={(e) =>
                  setDefaultModel(e.target.value as StoredWorkspaceSettings['defaultModel'])
                }
                className="mt-1 w-full rounded-lg border border-[#C6CFC7] bg-white px-3 py-2 text-xs text-[#172321]"
              >
                <option value="fast">Fast</option>
                <option value="thinking">Reasoning</option>
                <option value="search">Web Search</option>
              </select>
            </label>
          </div>
          <label className="block text-xs font-medium text-[#364440]">
            Primary Operating Group
            <select
              value={focusDivision}
              onChange={(e) => setFocusDivision(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#C6CFC7] bg-white px-3 py-2 text-xs text-[#172321]"
            >
              <option value="all">All 6 Operating Groups</option>
              {DIVISIONS.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </label>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={onExportBackup}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#C6CFC7] bg-white hover:bg-[#EAECE5] text-xs font-medium text-[#172321]"
            >
              <Download className="w-3.5 h-3.5" />
              Export JSON Backup
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#24786A] hover:bg-[#1C6055] disabled:opacity-50 text-xs font-semibold text-white"
            >
              {saving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : savedOk ? (
                <Check className="w-3.5 h-3.5" />
              ) : null}
              {savedOk ? 'Saved' : 'Save Settings'}
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 rounded-xl border border-[#DCE2DC] bg-white p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[#172321]">Plan Preference</h2>
              <p className="text-xs text-[#68736F] mt-0.5">
                Saved to your account. External payment checkout is disabled in this preview.
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#F2F3ED] border border-[#DCE2DC]">
              {(['monthly', 'annual'] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setBillingCycle(c)}
                  className={`px-2.5 py-1 rounded text-[11px] font-medium capitalize transition-colors ${
                    billingCycle === c
                      ? 'bg-white text-[#172321] shadow-xs'
                      : 'text-[#43504C] hover:text-[#172321]'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            {SAAS_PLANS.map((plan) => {
              const price = computePlanPriceDisplay(plan, billingCycle);
              const selected = planTier === plan.id;
              return (
                <button
                  key={plan.id}
                  type="button"
                  onClick={() => setPlanTier(plan.id)}
                  className={`w-full text-left rounded-xl border p-4 transition-colors ${
                    selected
                      ? 'border-[#24786A] bg-[#EAF3F0]'
                      : 'border-[#DCE2DC] bg-[#F2F3ED] hover:border-[#9CA3AF]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-semibold text-[#172321]">
                        {plan.name}{' '}
                        {selected && (
                          <span className="text-[11px] text-[#C84A12] font-medium ml-1.5">
                            Selected
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#43504C]">{plan.audience}</div>
                    </div>
                    <div className="text-right font-mono tabular-nums">
                      <div className="text-base font-semibold text-[#172321]">
                        {price.amountLabel}
                      </div>
                      <div className="text-[11px] text-[#68736F]">{price.cadenceLabel}</div>
                    </div>
                  </div>
                  <div className="mt-2.5 text-[11px] text-[#43504C] flex flex-wrap gap-x-3 gap-y-1">
                    <span>{plan.seatsIncluded}</span>
                    <span>· {plan.automationsLimit}</span>
                    <span>· {plan.formsLimit}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
