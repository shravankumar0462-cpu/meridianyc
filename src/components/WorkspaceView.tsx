import { useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Plus,
  Trash2,
  ExternalLink,
  RefreshCw,
  FileText,
  Briefcase,
  ClipboardCheck,
  Loader2,
  LogOut,
  AlertTriangle,
  Download,
  Zap,
  History,
  Settings,
  LayoutGrid,
  List,
  Search,
  CreditCard,
  Check,
  X,
  Lock,
  ArrowRight,
  Pencil,
} from 'lucide-react';
import {
  getTierDisplayLabel,
  hasTierAccess,
  type FeatureKey,
  type SubscriptionTier,
} from '../utils/entitlements';
import { GoogleSignInButton } from './GoogleSignInButton';
import { AutomationsTab, ActivityTab, OrgSettingsTab } from './WorkspaceAdminTabs';
import { WorkspaceBillingTab } from './WorkspaceBillingTab';
import { PageSkeleton } from './PageSkeleton';
import {
  getAccessToken,
  fetchUserDeals,
  createUserDeal,
  updateUserDeal,
  updateUserDealStage,
  deleteUserDeal,
  fetchUserDecisions,
  createUserDecision,
  updateUserDecisionStatus,
  deleteUserDecision,
  fetchFormsRegistry,
  saveFormRegistryItem,
  deleteFormRegistryItem,
  fetchUserAutomations,
  createUserAutomation,
  toggleUserAutomation,
  recordAutomationExecution,
  deleteUserAutomation,
  fetchUserActivity,
  logUserActivity,
  deleteUserActivityEvent,
  fetchWorkspaceSettings,
  saveWorkspaceSettings,
  type StoredDeal,
  type StoredDecision,
  type StoredFormItem,
  type StoredAutomation,
  type StoredActivityEvent,
  type StoredWorkspaceSettings,
} from '../lib/firebase';
import { ALL_VENTURES } from '../data/ventures';
import {
  buildDealsCsv,
  safeExternalUrl,
  type BillingCycle,
  type DemoRequestInput,
  type PlanTierId,
} from '../utils/saas';

export type WorkspaceSection =
  | 'forms'
  | 'crm'
  | 'decisions'
  | 'automations'
  | 'activity'
  | 'billing'
  | 'settings';

interface Props {
  user: User | null;
  isCheckingAuth: boolean;
  isLoggingIn: boolean;
  authNotice: string | null;
  formsConnected?: boolean;
  isConnectingForms?: boolean;
  onConnectGoogleForms?: () => Promise<void>;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  initialSection?: WorkspaceSection;
  preselectedPlan?: PlanTierId;
  settingsVersion?: number;
  demoRequests?: DemoRequestInput[];
  onDismissDemoRequest?: (leadId: string) => void;
  onOpenCheckout?: (plan: PlanTierId, cycle: BillingCycle, seats: number) => void;
  tier?: SubscriptionTier;
  onTriggerPaywall?: (feature: FeatureKey) => void;
}

interface ConfirmDialogState {
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => Promise<void>;
}

interface GoogleFormSummary {
  formId: string;
  title: string;
  responderUri: string;
  responseCount: number;
}

const DEFAULT_SETTINGS: StoredWorkspaceSettings = {
  orgName: 'Meridian Workspace',
  orgSlug: 'meridian-org',
  planTier: 'free',
  billingCycle: 'annual',
  seatCount: 1,
  defaultModel: 'fast',
  focusDivision: 'all',
};

const DEAL_STAGES: Array<{ id: StoredDeal['stage']; label: string }> = [
  { id: 'prospect', label: 'Prospect' },
  { id: 'diligence', label: 'Diligence' },
  { id: 'negotiation', label: 'Negotiation' },
  { id: 'closed', label: 'Closed' },
];

export function WorkspaceView({
  user,
  isCheckingAuth,
  isLoggingIn,
  authNotice,
  formsConnected = false,
  isConnectingForms = false,
  onConnectGoogleForms,
  onSignIn,
  onSignOut,
  initialSection = 'forms',
  preselectedPlan,
  settingsVersion = 0,
  demoRequests = [],
  onDismissDemoRequest,
  onOpenCheckout,
  tier = 'free',
}: Props) {
  const [section, setSection] = useState<WorkspaceSection>(initialSection);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checklistDismissed, setChecklistDismissed] = useState(() => {
    try {
      return localStorage.getItem('meridian_checklist_dismissed_v1') === '1';
    } catch {
      return false;
    }
  });

  const [deals, setDeals] = useState<StoredDeal[]>([]);
  const [decisions, setDecisions] = useState<StoredDecision[]>([]);
  const [formsRegistry, setFormsRegistry] = useState<StoredFormItem[]>([]);
  const [automations, setAutomations] = useState<StoredAutomation[]>([]);
  const [activityEvents, setActivityEvents] = useState<StoredActivityEvent[]>([]);
  const [orgSettings, setOrgSettings] = useState<StoredWorkspaceSettings>(DEFAULT_SETTINGS);
  const [settingsExisted, setSettingsExisted] = useState(false);
  const effectiveTier: SubscriptionTier =
    tier !== 'free' ? tier : orgSettings.planTier;
  const hasWorkspaceAccess = hasTierAccess(effectiveTier, 'starter');

  const [newFormTitle, setNewFormTitle] = useState('');
  const [newFormQuestions, setNewFormQuestions] = useState<string[]>([
    'Which startup track aligns best with your goals?',
  ]);
  const [newFormVenture, setNewFormVenture] = useState(1);
  const [lookupFormId, setLookupFormId] = useState('');
  const [formDetail, setFormDetail] = useState<GoogleFormSummary | null>(null);
  const [formsBusy, setFormsBusy] = useState(false);
  const [generatingQs, setGeneratingQs] = useState(false);

  const [crmView, setCrmView] = useState<'list' | 'kanban'>('kanban');
  const [crmQuery, setCrmQuery] = useState('');
  const [dealCompany, setDealCompany] = useState('');
  const [dealContact, setDealContact] = useState('');
  const [dealValue, setDealValue] = useState('12');
  const [dealVenture, setDealVenture] = useState(26);
  const [dealNotes, setDealNotes] = useState('');
  const [dealBriefId, setDealBriefId] = useState<string | null>(null);
  const [dealBriefs, setDealBriefs] = useState<Record<string, string>>({});
  const [editingDeal, setEditingDeal] = useState<StoredDeal | null>(null);
  const [savingDealEdit, setSavingDealEdit] = useState(false);

  const [decTitle, setDecTitle] = useState('');
  const [decSummary, setDecSummary] = useState('');
  const [decCategory, setDecCategory] = useState<StoredDecision['category']>('strategy');
  const [decFilter, setDecFilter] = useState<StoredDecision['category'] | 'all'>('all');

  const [runningAutoId, setRunningAutoId] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<ConfirmDialogState | null>(null);

  useEffect(() => {
    setSection(initialSection);
  }, [initialSection]);

  useEffect(() => {
    if (preselectedPlan) {
      setOrgSettings((prev) => ({ ...prev, planTier: preselectedPlan }));
    }
  }, [preselectedPlan]);

  const loadWorkspaceData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const [dList, decList, fList, aList, actList, cfg] = await Promise.all([
        fetchUserDeals(user.uid),
        fetchUserDecisions(user.uid),
        fetchFormsRegistry(user.uid),
        fetchUserAutomations(user.uid),
        fetchUserActivity(user.uid),
        fetchWorkspaceSettings(user.uid),
      ]);
      setDeals(dList);
      setDecisions(decList);
      setFormsRegistry(fList);
      setAutomations(aList);
      setActivityEvents(actList);
      if (cfg) {
        setOrgSettings(preselectedPlan ? { ...cfg, planTier: preselectedPlan } : cfg);
        setSettingsExisted(true);
      } else {
        setOrgSettings(
          preselectedPlan ? { ...DEFAULT_SETTINGS, planTier: preselectedPlan } : DEFAULT_SETTINGS
        );
        setSettingsExisted(false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load workspace data.');
    } finally {
      setLoading(false);
    }
  }, [user, preselectedPlan]);

  useEffect(() => {
    if (user) {
      void loadWorkspaceData();
    } else {
      setDeals([]);
      setDecisions([]);
      setFormsRegistry([]);
      setAutomations([]);
      setActivityEvents([]);
      setFormDetail(null);
    }
  }, [user, settingsVersion, loadWorkspaceData]);

  const filteredDeals = useMemo(() => {
    const q = crmQuery.trim().toLowerCase();
    if (!q) return deals;
    return deals.filter(
      (d) =>
        d.company.toLowerCase().includes(q) ||
        d.contactName.toLowerCase().includes(q) ||
        d.notes.toLowerCase().includes(q)
    );
  }, [deals, crmQuery]);

  const totalPipelineM = useMemo(
    () => deals.reduce((acc, d) => acc + d.valueMillions, 0),
    [deals]
  );

  const filteredDecisions = useMemo(
    () => (decFilter === 'all' ? decisions : decisions.filter((d) => d.category === decFilter)),
    [decisions, decFilter]
  );

  const handleGenerateFormQuestions = async () => {
    setGeneratingQs(true);
    setError(null);
    try {
      const res = await fetch('/api/gemini/form-questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ventureNumber: newFormVenture,
          formTitle: newFormTitle.trim() || 'Partner Intake',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not draft questions.');
        return;
      }
      if (Array.isArray(data.questions) && data.questions.length > 0) {
        setNewFormQuestions(data.questions);
      }
    } catch {
      setError('Network error drafting intake questions.');
    } finally {
      setGeneratingQs(false);
    }
  };

  const handleCreateGoogleForm = async () => {
    if (!user || !newFormTitle.trim()) return;
    const token = getAccessToken();
    if (!token) {
      setError('Click "Connect Google Forms" above to authorize live Google Forms creation.');
      return;
    }
    setFormsBusy(true);
    setError(null);
    try {
      const createRes = await fetch('https://forms.googleapis.com/v1/forms', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          info: { title: newFormTitle.trim() },
        }),
      });
      if (createRes.status === 401 || createRes.status === 403) {
        setError('Google Forms authorization is required. Sign in again to grant access.');
        return;
      }
      if (!createRes.ok) {
        const body = await createRes.text();
        throw new Error(`Google Forms API error (${createRes.status}): ${body.slice(0, 160)}`);
      }
      const created = await createRes.json();
      const formId = String(created.formId ?? '');
      const responderUri = String(created.responderUri ?? '');

      const validQs = newFormQuestions.map((q) => q.trim()).filter(Boolean).slice(0, 6);
      if (formId && validQs.length > 0) {
        await fetch(
          `https://forms.googleapis.com/v1/forms/${encodeURIComponent(formId)}:batchUpdate`,
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              requests: validQs.map((qTitle, index) => ({
                createItem: {
                  item: {
                    title: qTitle,
                    questionItem: {
                      question: {
                        required: index === 0,
                        textQuestion: { paragraph: index > 0 },
                      },
                    },
                  },
                  location: { index },
                },
              })),
            }),
          }
        );
      }

      const titleSaved = newFormTitle.trim();
      await saveFormRegistryItem(user.uid, {
        formId,
        title: titleSaved,
        responderUri,
        ventureNumber: newFormVenture,
      });
      await logUserActivity(user.uid, {
        area: 'forms',
        action: 'Created Google Form',
        detail: `${titleSaved} (${validQs.length} questions, Track #${newFormVenture})`,
      });

      setNewFormTitle('');
      setFormDetail({
        formId,
        title: titleSaved,
        responderUri,
        responseCount: 0,
      });
      await loadWorkspaceData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create Google Form.');
    } finally {
      setFormsBusy(false);
    }
  };

  const handleInspectForm = async (idToFetch: string) => {
    const cleanId = idToFetch.trim();
    if (!cleanId) return;
    const token = getAccessToken();
    if (!token) {
      setError('Click "Connect Google Forms" above to inspect live Google Forms responses.');
      return;
    }
    setFormsBusy(true);
    setError(null);
    try {
      const safeId = encodeURIComponent(cleanId);
      const [formRes, respRes] = await Promise.all([
        fetch(`https://forms.googleapis.com/v1/forms/${safeId}`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`https://forms.googleapis.com/v1/forms/${safeId}/responses`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);
      if (!formRes.ok) {
        throw new Error(
          `Could not fetch form (${formRes.status}). Confirm the Form ID and permissions.`
        );
      }
      const formJson = await formRes.json();
      const respJson = respRes.ok ? await respRes.json() : { responses: [] };
      setFormDetail({
        formId: cleanId,
        title: String(formJson.info?.title ?? cleanId),
        responderUri: String(formJson.responderUri ?? ''),
        responseCount: Array.isArray(respJson.responses) ? respJson.responses.length : 0,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to inspect form.');
    } finally {
      setFormsBusy(false);
    }
  };

  const handleCreateDeal = async () => {
    if (!user || !dealCompany.trim()) return;
    setError(null);
    try {
      const valueNum = Math.max(0, Number(dealValue) || 0);
      await createUserDeal(user.uid, {
        company: dealCompany.trim(),
        contactName: dealContact.trim() || 'Executive Contact',
        valueMillions: valueNum,
        ventureNumber: dealVenture,
        stage: 'prospect',
        notes: dealNotes.trim(),
      });
      await logUserActivity(user.uid, {
        area: 'crm',
        action: 'Logged CRM Deal',
        detail: `${dealCompany.trim()} ($${valueNum}M, Track #${dealVenture})`,
      });
      setDealCompany('');
      setDealContact('');
      setDealNotes('');
      await loadWorkspaceData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add deal.');
    }
  };

  const handleSaveDealEdit = async () => {
    if (!user || !editingDeal || !editingDeal.company.trim()) return;
    setSavingDealEdit(true);
    setError(null);
    try {
      const valueNum = Math.max(0, Number(editingDeal.valueMillions) || 0);
      await updateUserDeal(user.uid, editingDeal.id, {
        company: editingDeal.company.trim(),
        contactName: editingDeal.contactName.trim() || 'Executive Contact',
        ventureNumber: editingDeal.ventureNumber,
        stage: editingDeal.stage,
        valueMillions: valueNum,
        notes: editingDeal.notes.trim(),
      });
      await logUserActivity(user.uid, {
        area: 'crm',
        action: 'Updated CRM Deal',
        detail: `${editingDeal.company.trim()} ($${valueNum}M, ${editingDeal.stage})`,
      });
      setEditingDeal(null);
      await loadWorkspaceData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update deal.');
    } finally {
      setSavingDealEdit(false);
    }
  };

  const handleSeedStarterDeals = async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const samples: Array<Omit<StoredDeal, 'id'>> = [
        {
          company: 'Northstar Orbital Logistics',
          contactName: 'VP Launch Procurement',
          ventureNumber: 1,
          stage: 'negotiation',
          valueMillions: 42,
          notes: 'Multi-manifest reusable rideshare agreement for Q3 payload series.',
        },
        {
          company: 'Keystone Precision Manufacturing',
          contactName: 'Director of Operations',
          ventureNumber: 3,
          stage: 'diligence',
          valueMillions: 18,
          notes: 'Pilot cell deployment evaluating 4 articulated assembly units.',
        },
        {
          company: 'Pacific Grid Compute',
          contactName: 'Chief Infrastructure Officer',
          ventureNumber: 24,
          stage: 'prospect',
          valueMillions: 65,
          notes: 'Evaluating offshore thermal-cooled compute lease capacity.',
        },
      ];
      for (const s of samples) {
        await createUserDeal(user.uid, s);
      }
      await logUserActivity(user.uid, {
        area: 'crm',
        action: 'Loaded starter pipeline',
        detail: 'Added 3 sample enterprise opportunities to CRM.',
      });
      await loadWorkspaceData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add starter deals.');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateDealBrief = async (deal: StoredDeal) => {
    setDealBriefId(deal.id);
    setError(null);
    try {
      const res = await fetch('/api/gemini/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ventureNumber: deal.ventureNumber,
          memoType: 'deal',
          taskPrompt: `Prepare a concise enterprise deal brief for "${deal.company}" (Contact: ${deal.contactName}, Stage: ${deal.stage}, Value: $${deal.valueMillions}M). Context: ${deal.notes || 'Initial enterprise exploration.'}`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not draft deal brief.');
        return;
      }
      setDealBriefs((prev) => ({ ...prev, [deal.id]: data.text || '' }));
    } catch {
      setError('Network error drafting deal brief.');
    } finally {
      setDealBriefId(null);
    }
  };

  const handleExportDealsCsv = () => {
    const csv = buildDealsCsv(deals);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'meridian-crm-pipeline.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCreateDecision = async () => {
    if (!user || !decTitle.trim() || !decSummary.trim()) return;
    setError(null);
    try {
      await createUserDecision(user.uid, {
        title: decTitle.trim(),
        summary: decSummary.trim(),
        category: decCategory,
        status: 'open',
      });
      await logUserActivity(user.uid, {
        area: 'decisions',
        action: 'Recorded Decision',
        detail: `${decTitle.trim()} (${decCategory})`,
      });
      setDecTitle('');
      setDecSummary('');
      await loadWorkspaceData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to record decision.');
    }
  };

  const handleRunAutomation = async (rule: StoredAutomation) => {
    if (!user) return;
    setRunningAutoId(rule.id);
    setError(null);
    try {
      const res = await fetch('/api/gemini/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ventureNumber: rule.ventureNumber,
          taskPrompt: rule.actionPrompt,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Workflow run failed.');
        return;
      }
      const output = String(data.text ?? '');
      await recordAutomationExecution(user.uid, rule.id, rule.runCount + 1, output);
      await logUserActivity(user.uid, {
        area: 'automations',
        action: 'Ran workflow rule',
        detail: `${rule.name} (Run #${rule.runCount + 1})`,
      });
      await loadWorkspaceData();
    } catch {
      setError('Network error running workflow rule.');
    } finally {
      setRunningAutoId(null);
    }
  };

  const handleExportWorkspaceJson = () => {
    const backup = {
      exportedAt: new Date().toISOString(),
      organization: orgSettings,
      deals,
      decisions,
      formsRegistry,
      automations,
      activityEvents,
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${orgSettings.orgSlug || 'meridian'}-workspace-backup.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (isCheckingAuth) {
    return <PageSkeleton view="workspace" />;
  }

  // Signed-out connect screen (zero fake Workspace data before sign-in)
  if (!user) {
    return (
      <div className="max-w-[900px] mx-auto px-6 py-16 sm:py-20">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-8 sm:p-12 text-center space-y-6 shadow-[0_1px_3px_rgba(17,19,24,0.04)]">
          <div className="text-xs font-medium text-[#F26522]">
            Google Forms · CRM Pipeline · Decisions · Activity Log
          </div>
          <h1 className="text-3xl font-semibold tracking-tight text-[#111318]">
            Sign in or create your Meridian workspace
          </h1>
          <p className="text-sm text-[#4B5563] max-w-xl mx-auto leading-relaxed">
            Use your Google account to create a new workspace or resume your existing one. Google Forms access is completely optional and only requested when you choose to connect Forms.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-left pt-2">
            {[
              {
                title: 'Google Forms',
                desc: 'Connect on demand to create forms directly in your Drive and inspect live responses.',
              },
              {
                title: 'CRM & Decisions',
                desc: 'Move deals across stages, draft deal briefs, and keep an approval record.',
              },
              {
                title: 'Rules & Backups',
                desc: 'Save repeatable prompts, review every change, and export JSON or CSV anytime.',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-4"
              >
                <div className="text-xs font-semibold text-[#111318]">{item.title}</div>
                <p className="text-xs text-[#4B5563] mt-1 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>

          <div className="flex flex-col items-center gap-2 pt-3">
            <GoogleSignInButton onClick={() => void onSignIn()} disabled={isLoggingIn} />
            <span className="text-[11px] text-[#6B7280]">
              New accounts are created automatically on first sign-in.
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (
    loading &&
    deals.length === 0 &&
    decisions.length === 0 &&
    formsRegistry.length === 0 &&
    automations.length === 0
  ) {
    return <PageSkeleton view="workspace" />;
  }

  return (
    <div className="max-w-[1360px] mx-auto px-6 py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E5E7EB] pb-6">
        <div>
          <div className="text-xs font-medium text-[#F26522]">
            {orgSettings.orgName} · {getTierDisplayLabel(effectiveTier)}
          </div>
          <h1 className="text-3xl font-semibold tracking-tight text-[#111318] mt-0.5">
            Workspace
          </h1>
          <p className="text-sm text-[#4B5563] mt-1">
            Signed in as <span className="font-medium text-[#111318]">{user.email}</span>
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void loadWorkspaceData()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D1D5DB] bg-white hover:bg-[#F3F4F6] text-xs font-medium text-[#111318]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => void onSignOut()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D1D5DB] bg-white hover:bg-[#F3F4F6] text-xs font-medium text-[#111318]"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Section Navigation */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F6F7F9] border border-[#E5E7EB] overflow-x-auto w-full sm:w-fit">
        {(
          [
            { id: 'forms', label: 'Google Forms', icon: FileText },
            { id: 'crm', label: `CRM (${deals.length})`, icon: Briefcase },
            { id: 'decisions', label: `Decisions (${decisions.length})`, icon: ClipboardCheck },
            { id: 'automations', label: `Rules (${automations.length})`, icon: Zap },
            { id: 'billing', label: 'Billing & Growth', icon: CreditCard },
            { id: 'activity', label: 'Activity', icon: History },
            { id: 'settings', label: 'Settings', icon: Settings },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setSection(id)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              section === id
                ? 'bg-white text-[#111318] shadow-xs'
                : 'text-[#4B5563] hover:text-[#111318]'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* Reactive Onboarding Checklist (hidden when dismissed or fully done) */}
      {(() => {
        const steps = [
          { label: 'Create a Google Form', done: formsRegistry.length > 0, target: 'forms' as WorkspaceSection },
          { label: 'Add your first CRM deal', done: deals.length > 0, target: 'crm' as WorkspaceSection },
          { label: 'Save a workflow rule', done: automations.length > 0, target: 'automations' as WorkspaceSection },
          { label: 'Review plan & seats', done: settingsExisted, target: 'billing' as WorkspaceSection },
        ];
        const completed = steps.filter((s) => s.done).length;
        if (checklistDismissed || completed === steps.length || loading) return null;
        return (
          <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-[#111318]">
                  Workspace setup · {completed} of {steps.length} complete
                </div>
                <p className="text-[11px] text-[#6B7280] mt-0.5">
                  Progress reflects real records saved in your account.
                </p>
              </div>
              <button
                type="button"
                aria-label="Dismiss setup checklist"
                onClick={() => {
                  setChecklistDismissed(true);
                  try {
                    localStorage.setItem('meridian_checklist_dismissed_v1', '1');
                  } catch {
                    // Ignore storage error
                  }
                }}
                className="p-1 rounded-md text-[#6B7280] hover:text-[#111318] hover:bg-[#ECEEF2]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              {steps.map((st) => (
                <button
                  key={st.label}
                  type="button"
                  onClick={() => setSection(st.target)}
                  className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                    st.done
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                      : 'border-[#E5E7EB] bg-white hover:border-[#F26522] text-[#111318]'
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                      st.done ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-[#D1D5DB]'
                    }`}
                  >
                    {st.done && <Check className="w-2.5 h-2.5" />}
                  </span>
                  <span className="truncate font-medium">{st.label}</span>
                </button>
              ))}
            </div>
          </div>
        );
      })()}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {!hasWorkspaceAccess && section !== 'billing' && (
        <div className="rounded-2xl border border-[#E5E7EB] bg-[#F6F7F9] p-8 sm:p-12 text-center space-y-6">
          <div className="inline-flex items-center gap-1.5 text-xs font-mono text-[#F26522]">
            <Lock className="w-3.5 h-3.5" />
            <span>Free Preview · Subscription Required</span>
          </div>
          <div className="max-w-xl mx-auto space-y-2">
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#111318]">
              Unlock your full Meridian Workspace
            </h2>
            <p className="text-sm text-[#4B5563] leading-relaxed">
              Google Forms intake (optional OAuth), CRM deal pipeline, team decisions, workflow automations, and JSON backups are configured under the Starter ($39/mo) and Growth ($159/mo) demo plan tiers. No live billing is connected.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-2xl mx-auto text-left">
            {[
              { title: 'Google Forms Intake', desc: 'Create real forms in your Drive and monitor responses.' },
              { title: 'CRM Kanban & Funnel', desc: 'Track prospects, diligence, and closed revenue.' },
              { title: 'Automations & Backups', desc: 'Save repeatable prompts, audit trail, and JSON exports.' },
            ].map((item) => (
              <div key={item.title} className="rounded-xl border border-[#E5E7EB] bg-white p-4 opacity-80">
                <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#111318]">
                  <span>{item.title}</span>
                  <Lock className="w-3 h-3 text-[#6B7280]" />
                </div>
                <p className="text-xs text-[#6B7280] mt-1">{item.desc}</p>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onOpenCheckout?.('starter', 'annual', 3)}
              className="h-11 px-6 rounded-lg bg-[#F26522] hover:bg-[#DC5416] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
            >
              Configure Starter Demo Plan
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onOpenCheckout?.('growth', 'annual', 10)}
              className="h-11 px-5 rounded-lg border border-[#D1D5DB] bg-white hover:bg-[#ECEEF2] text-[#111318] text-sm font-semibold transition-colors"
            >
              Configure Growth Demo Plan
            </button>
          </div>
          <p className="text-[11px] text-[#6B7280]">
            No live payment processor is connected in this release. Configuring a plan saves your workspace tier preference and exports a demo quote — no card is charged.
          </p>
        </div>
      )}

      {hasWorkspaceAccess && section === 'forms' && (
        <div className="space-y-4">
          {!formsConnected && !getAccessToken() && (
            <div className="rounded-xl border border-[#F26522]/30 bg-[#FFF7F3] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-xs font-semibold text-[#111318]">
                  Google Forms access is optional and requires OAuth consent + Forms API permissions
                </div>
                <p className="text-xs text-[#4B5563] mt-0.5">
                  Your Meridian account is signed in. Authorize Google Forms only if the Google Forms API is enabled on your OAuth project and you want to create live forms or fetch response counts.
                </p>
              </div>
              {onConnectGoogleForms && (
                <button
                  type="button"
                  disabled={isConnectingForms}
                  onClick={() => void onConnectGoogleForms()}
                  className="px-4 py-2 rounded-lg bg-[#F26522] hover:bg-[#DC5416] disabled:opacity-50 text-white text-xs font-semibold whitespace-nowrap shrink-0"
                >
                  {isConnectingForms ? 'Connecting…' : 'Connect Google Forms'}
                </button>
              )}
            </div>
          )}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-xl border border-[#E5E7EB] bg-white p-6 space-y-4">
              <h2 className="text-base font-semibold text-[#111318]">Create Google Form</h2>
              <label className="block text-xs font-medium text-[#374151]">
                Form Title
                <input
                  type="text"
                  value={newFormTitle}
                  onChange={(e) => setNewFormTitle(e.target.value)}
                  placeholder="Venture Partner Intake — Q1"
                  className="mt-1 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-sm text-[#111318] focus:border-[#F26522] focus:outline-none"
                />
              </label>
              <label className="block text-xs font-medium text-[#374151]">
                Linked Track
                <select
                  value={newFormVenture}
                  onChange={(e) => setNewFormVenture(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-xs text-[#111318] focus:border-[#F26522] focus:outline-none"
                >
                  {ALL_VENTURES.map((v) => (
                    <option key={v.number} value={v.number}>
                      {String(v.number).padStart(2, '0')} · {v.title}
                    </option>
                  ))}
                </select>
              </label>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#374151]">
                    Questions ({newFormQuestions.length})
                  </span>
                  <button
                    type="button"
                    disabled={generatingQs}
                    onClick={() => void handleGenerateFormQuestions()}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#F26522] hover:text-[#DC5416] disabled:opacity-50"
                  >
                    {generatingQs ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <FileText className="w-3 h-3" />
                    )}
                    Draft 4 questions
                  </button>
                </div>
                <div className="space-y-2">
                  {newFormQuestions.map((q, idx) => (
                    <div key={idx} className="flex gap-1.5">
                      <input
                        type="text"
                        value={q}
                        onChange={(e) =>
                          setNewFormQuestions((prev) =>
                            prev.map((item, i) => (i === idx ? e.target.value : item))
                          )
                        }
                        className="flex-1 rounded-lg border border-[#D1D5DB] bg-white px-3 py-1.5 text-xs text-[#111318] focus:border-[#F26522] focus:outline-none"
                      />
                      {newFormQuestions.length > 1 && (
                        <button
                          type="button"
                          aria-label={`Remove question ${idx + 1}`}
                          onClick={() =>
                            setNewFormQuestions((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="p-1.5 rounded-lg border border-[#D1D5DB] text-[#6B7280] hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  ))}
                  {newFormQuestions.length < 6 && (
                    <button
                      type="button"
                      onClick={() => setNewFormQuestions((prev) => [...prev, ''])}
                      className="text-xs font-medium text-[#4B5563] hover:text-[#111318]"
                    >
                      + Add question
                    </button>
                  )}
                </div>
              </div>

              <button
                type="button"
                disabled={formsBusy || !newFormTitle.trim()}
                onClick={() =>
                  setConfirmState({
                    title: 'Create a new Google Form?',
                    description: `This will create "${newFormTitle.trim()}" in your Google Forms account with ${newFormQuestions.filter((q) => q.trim()).length} questions.`,
                    confirmLabel: 'Create Form',
                    onConfirm: handleCreateGoogleForm,
                  })
                }
                className="w-full h-10 rounded-lg bg-[#F26522] hover:bg-[#DC5416] disabled:opacity-45 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
              >
                {formsBusy ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Plus className="w-3.5 h-3.5" />
                )}
                Create Intake Form
              </button>
            </div>

            <div className="rounded-xl border border-[#E5E7EB] bg-white p-6 space-y-3">
              <h2 className="text-base font-semibold text-[#111318]">Inspect Existing Form</h2>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={lookupFormId}
                  onChange={(e) => setLookupFormId(e.target.value)}
                  placeholder="Paste Google Form ID…"
                  className="flex-1 rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-xs text-[#111318] focus:border-[#F26522] focus:outline-none"
                />
                <button
                  type="button"
                  disabled={formsBusy || !lookupFormId.trim()}
                  onClick={() => void handleInspectForm(lookupFormId)}
                  className="px-4 py-2 rounded-lg border border-[#D1D5DB] bg-white hover:bg-[#F3F4F6] text-xs font-medium text-[#111318] disabled:opacity-45 whitespace-nowrap"
                >
                  Load Responses
                </button>
              </div>
              {formDetail && (
                <div className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-4 space-y-1.5 text-xs">
                  <div className="font-semibold text-[#111318]">{formDetail.title}</div>
                  <div className="text-[#4B5563] font-mono">
                    Responses: {formDetail.responseCount}
                  </div>
                  {(() => {
                    const safeUrl = safeExternalUrl(formDetail.responderUri);
                    return safeUrl ? (
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-[#F26522] hover:underline pt-1"
                      >
                        Open responder link
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    ) : null;
                  })()}
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-7 rounded-xl border border-[#E5E7EB] bg-white p-6 space-y-4">
            <h2 className="text-base font-semibold text-[#111318]">Saved Forms</h2>
            {formsRegistry.length === 0 ? (
              <div className="py-12 text-center text-sm text-[#6B7280]">
                No Google Forms linked yet. Create your first intake form on the left.
              </div>
            ) : (
              <div className="divide-y divide-[#F0F1F4]">
                {formsRegistry.map((item) => (
                  <div key={item.id} className="py-4 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-[#111318] truncate">
                        {item.title}
                      </div>
                      <div className="text-xs text-[#6B7280] mt-0.5 font-mono truncate">
                        Track #{String(item.ventureNumber).padStart(2, '0')} · {item.formId}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleInspectForm(item.formId)}
                        className="px-3 py-1.5 rounded-lg border border-[#D1D5DB] bg-white hover:bg-[#F3F4F6] text-xs font-medium text-[#111318]"
                      >
                        Responses
                      </button>
                      {(() => {
                        const safeItemUrl = safeExternalUrl(item.responderUri);
                        return safeItemUrl ? (
                          <a
                            href={safeItemUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Open ${item.title}`}
                            className="p-1.5 rounded-lg border border-[#D1D5DB] text-[#4B5563] hover:text-[#111318]"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        ) : null;
                      })()}
                      <button
                        type="button"
                        aria-label={`Remove ${item.title}`}
                        onClick={() =>
                          setConfirmState({
                            title: 'Remove form link from Meridian?',
                            description: `This removes "${item.title}" from your Meridian registry. Your original Google Form remains untouched in Google Drive.`,
                            confirmLabel: 'Remove Link',
                            onConfirm: async () => {
                              await deleteFormRegistryItem(user.uid, item.id);
                              await logUserActivity(user.uid, {
                                area: 'forms',
                                action: 'Removed form link',
                                detail: item.title,
                              });
                              await loadWorkspaceData();
                            },
                          })
                        }
                        className="p-1.5 rounded-lg border border-[#D1D5DB] text-[#4B5563] hover:text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          </div>
        </div>
      )}

      {hasWorkspaceAccess && section === 'crm' && (
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-xl border border-[#E5E7EB] bg-white p-4">
            <div className="flex flex-wrap items-center gap-6">
              <div>
                <div className="text-[11px] font-medium text-[#6B7280]">Total Pipeline</div>
                <div className="text-xl font-semibold font-mono tabular-nums text-[#111318]">
                  ${totalPipelineM.toLocaleString('en-US')}M
                </div>
              </div>
              <div>
                <div className="text-[11px] font-medium text-[#6B7280]">Open Deals</div>
                <div className="text-xl font-semibold font-mono tabular-nums text-[#F26522]">
                  {deals.filter((d) => d.stage !== 'closed').length}
                </div>
              </div>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={crmQuery}
                  onChange={(e) => setCrmQuery(e.target.value)}
                  placeholder="Filter deals…"
                  className="h-9 pl-8 pr-3 rounded-lg border border-[#D1D5DB] bg-white text-xs text-[#111318] focus:border-[#F26522] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {deals.length === 0 && (
                <button
                  type="button"
                  onClick={() => void handleSeedStarterDeals()}
                  className="h-9 px-3 rounded-lg border border-[#F26522] bg-[#FFF4EE] hover:bg-[#FFE8DB] text-xs font-medium text-[#C84A12]"
                >
                  Load 3 Sample Deals
                </button>
              )}
              <button
                type="button"
                disabled={deals.length === 0}
                onClick={handleExportDealsCsv}
                className="h-9 px-3 rounded-lg border border-[#D1D5DB] bg-white hover:bg-[#F3F4F6] disabled:opacity-45 text-xs font-medium text-[#111318] inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </button>
              <div className="flex items-center gap-1 p-1 rounded-lg bg-[#F6F7F9] border border-[#E5E7EB]">
                <button
                  type="button"
                  onClick={() => setCrmView('kanban')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium ${
                    crmView === 'kanban'
                      ? 'bg-white text-[#111318] shadow-xs'
                      : 'text-[#4B5563]'
                  }`}
                >
                  <LayoutGrid className="w-3 h-3" />
                  Board
                </button>
                <button
                  type="button"
                  onClick={() => setCrmView('list')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium ${
                    crmView === 'list'
                      ? 'bg-white text-[#111318] shadow-xs'
                      : 'text-[#4B5563]'
                  }`}
                >
                  <List className="w-3 h-3" />
                  List
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-3 rounded-xl border border-[#E5E7EB] bg-white p-5 space-y-3.5">
              <h2 className="text-sm font-semibold text-[#111318]">Add Deal</h2>
              <input
                type="text"
                value={dealCompany}
                onChange={(e) => setDealCompany(e.target.value)}
                placeholder="Organization name"
                className="w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-xs text-[#111318] focus:border-[#F26522] focus:outline-none"
              />
              <input
                type="text"
                value={dealContact}
                onChange={(e) => setDealContact(e.target.value)}
                placeholder="Contact name"
                className="w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-xs text-[#111318] focus:border-[#F26522] focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={0}
                  value={dealValue}
                  onChange={(e) => setDealValue(e.target.value)}
                  placeholder="Value ($M)"
                  className="w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-xs font-mono text-[#111318] focus:border-[#F26522] focus:outline-none"
                />
                <select
                  value={dealVenture}
                  onChange={(e) => setDealVenture(Number(e.target.value))}
                  className="w-full rounded-lg border border-[#D1D5DB] bg-white px-2 py-2 text-xs text-[#111318]"
                >
                  {ALL_VENTURES.map((v) => (
                    <option key={v.number} value={v.number}>
                      #{v.number} {v.title}
                    </option>
                  ))}
                </select>
              </div>
              <textarea
                value={dealNotes}
                onChange={(e) => setDealNotes(e.target.value)}
                rows={2}
                placeholder="Key context or next action…"
                className="w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-xs text-[#111318] focus:border-[#F26522] focus:outline-none"
              />
              <button
                type="button"
                disabled={!dealCompany.trim()}
                onClick={() => void handleCreateDeal()}
                className="w-full h-9 rounded-lg bg-[#F26522] hover:bg-[#DC5416] disabled:opacity-45 text-white text-xs font-semibold"
              >
                Log Deal
              </button>
            </div>

            <div className="lg:col-span-9">
              {crmView === 'kanban' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
                  {DEAL_STAGES.map((col) => {
                    const colDeals = filteredDeals.filter((d) => d.stage === col.id);
                    const colSum = colDeals.reduce((acc, d) => acc + d.valueMillions, 0);
                    return (
                      <div
                        key={col.id}
                        className="rounded-xl border border-[#E5E7EB] bg-[#F6F7F9] p-3 space-y-3 min-h-[260px]"
                      >
                        <div className="flex items-center justify-between text-xs pb-2 border-b border-[#E5E7EB]">
                          <span className="font-semibold text-[#111318]">
                            {col.label} ({colDeals.length})
                          </span>
                          <span className="font-mono text-[#4B5563]">${colSum}M</span>
                        </div>
                        {colDeals.length === 0 ? (
                          <div className="text-[11px] text-[#6B7280] py-6 text-center">Empty</div>
                        ) : (
                          colDeals.map((d) => (
                            <div
                              key={d.id}
                              className="rounded-lg border border-[#E5E7EB] bg-white p-3 space-y-2 shadow-[0_1px_2px_rgba(17,19,24,0.03)]"
                            >
                              <div className="text-xs font-semibold text-[#111318] leading-snug">
                                {d.company}
                              </div>
                              <div className="text-[11px] text-[#4B5563]">
                                Track #{String(d.ventureNumber).padStart(2, '0')} ·{' '}
                                <span className="font-mono font-semibold text-[#F26522]">
                                  ${d.valueMillions}M
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-1 pt-1">
                                <select
                                  value={d.stage}
                                  disabled={d.stage === 'closed'}
                                  aria-label={`Stage for ${d.company}`}
                                  onChange={(e) => {
                                    const nextStage = e.target.value as StoredDeal['stage'];
                                    void updateUserDealStage(user.uid, d.id, nextStage)
                                      .then(() =>
                                        logUserActivity(user.uid, {
                                          area: 'crm',
                                          action: 'Updated deal stage',
                                          detail: `${d.company} → ${nextStage}`,
                                        })
                                      )
                                      .then(loadWorkspaceData);
                                  }}
                                  className="rounded border border-[#D1D5DB] bg-white px-1.5 py-1 text-[11px] text-[#111318] disabled:opacity-50"
                                >
                                  <option value="prospect">Prospect</option>
                                  <option value="diligence">Diligence</option>
                                  <option value="negotiation">Negotiation</option>
                                  <option value="closed">Closed</option>
                                </select>
                                <div className="flex items-center gap-1">
                                  {d.stage !== 'closed' && (
                                    <button
                                      type="button"
                                      title="Edit deal"
                                      aria-label={`Edit deal ${d.company}`}
                                      onClick={() => setEditingDeal({ ...d })}
                                      className="p-1 rounded text-[#6B7280] hover:text-[#111318] hover:bg-[#F3F4F6]"
                                    >
                                      <Pencil className="w-3 h-3" />
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    title="Draft deal brief"
                                    disabled={dealBriefId === d.id}
                                    onClick={() => void handleGenerateDealBrief(d)}
                                    className="p-1 rounded text-[#F26522] hover:bg-[#FFF4EE]"
                                  >
                                    {dealBriefId === d.id ? (
                                      <Loader2 className="w-3 h-3 animate-spin" />
                                    ) : (
                                      <FileText className="w-3 h-3" />
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    aria-label={`Delete deal ${d.company}`}
                                    onClick={() =>
                                      setConfirmState({
                                        title: `Delete "${d.company}"?`,
                                        description:
                                          'This permanently deletes the deal from your workspace.',
                                        confirmLabel: 'Delete Deal',
                                        onConfirm: async () => {
                                          await deleteUserDeal(user.uid, d.id);
                                          await logUserActivity(user.uid, {
                                            area: 'crm',
                                            action: 'Deleted deal',
                                            detail: d.company,
                                          });
                                          await loadWorkspaceData();
                                        },
                                      })
                                    }
                                    className="p-1 rounded text-[#6B7280] hover:text-red-700 hover:bg-red-50"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </div>
                              </div>
                              {dealBriefs[d.id] && (
                                <p className="text-[11px] text-[#374151] whitespace-pre-wrap pt-2 border-t border-[#F0F1F4] leading-relaxed">
                                  {dealBriefs[d.id]}
                                </p>
                              )}
                            </div>
                          ))
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-xl border border-[#E5E7EB] bg-white p-6">
                  {filteredDeals.length === 0 ? (
                    <div className="py-12 text-center text-sm text-[#6B7280]">
                      No deals match your search.
                    </div>
                  ) : (
                    <div className="divide-y divide-[#F0F1F4]">
                      {filteredDeals.map((d) => (
                        <div key={d.id} className="py-4 space-y-2">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                              <div className="text-sm font-medium text-[#111318]">{d.company}</div>
                              <div className="text-xs text-[#4B5563] mt-0.5">
                                {d.contactName} · Track #{String(d.ventureNumber).padStart(2, '0')} ·{' '}
                                <span className="font-mono font-semibold text-[#111318]">
                                  ${d.valueMillions}M
                                </span>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              {d.stage !== 'closed' && (
                                <button
                                  type="button"
                                  aria-label={`Edit deal ${d.company}`}
                                  onClick={() => setEditingDeal({ ...d })}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#D1D5DB] bg-white hover:bg-[#F3F4F6] text-xs font-medium text-[#111318]"
                                >
                                  <Pencil className="w-3 h-3" />
                                  Edit
                                </button>
                              )}
                              <button
                                type="button"
                                disabled={dealBriefId === d.id}
                                onClick={() => void handleGenerateDealBrief(d)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#D1D5DB] bg-white hover:bg-[#F3F4F6] text-xs font-medium text-[#111318]"
                              >
                                {dealBriefId === d.id ? (
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                ) : (
                                  <FileText className="w-3 h-3 text-[#F26522]" />
                                )}
                                Brief
                              </button>
                              <select
                                value={d.stage}
                                disabled={d.stage === 'closed'}
                                onChange={(e) => {
                                  const nextStage = e.target.value as StoredDeal['stage'];
                                  void updateUserDealStage(user.uid, d.id, nextStage)
                                    .then(() =>
                                      logUserActivity(user.uid, {
                                        area: 'crm',
                                        action: 'Updated deal stage',
                                        detail: `${d.company} → ${nextStage}`,
                                      })
                                    )
                                    .then(loadWorkspaceData);
                                }}
                                className="rounded-lg border border-[#D1D5DB] bg-white px-2.5 py-1.5 text-xs text-[#111318] disabled:opacity-60"
                              >
                                <option value="prospect">Prospect</option>
                                <option value="diligence">Diligence</option>
                                <option value="negotiation">Negotiation</option>
                                <option value="closed">Closed</option>
                              </select>
                              <button
                                type="button"
                                aria-label={`Delete deal ${d.company}`}
                                onClick={() =>
                                  setConfirmState({
                                    title: `Delete "${d.company}"?`,
                                    description:
                                      'This permanently deletes the deal from your workspace.',
                                    confirmLabel: 'Delete Deal',
                                    onConfirm: async () => {
                                      await deleteUserDeal(user.uid, d.id);
                                      await logUserActivity(user.uid, {
                                        area: 'crm',
                                        action: 'Deleted deal',
                                        detail: d.company,
                                      });
                                      await loadWorkspaceData();
                                    },
                                  })
                                }
                                className="p-1.5 rounded-lg border border-[#D1D5DB] text-[#4B5563] hover:text-red-700 hover:bg-red-50"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                          {dealBriefs[d.id] && (
                            <div className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-3 text-xs text-[#374151] whitespace-pre-wrap">
                              {dealBriefs[d.id]}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {section === 'decisions' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 rounded-xl border border-[#E5E7EB] bg-white p-6 space-y-4">
            <h2 className="text-base font-semibold text-[#111318]">Record Decision</h2>
            <input
              type="text"
              value={decTitle}
              onChange={(e) => setDecTitle(e.target.value)}
              placeholder="Decision headline"
              className="w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-sm text-[#111318] focus:border-[#F26522] focus:outline-none"
            />
            <select
              value={decCategory}
              onChange={(e) => setDecCategory(e.target.value as StoredDecision['category'])}
              className="w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-xs text-[#111318]"
            >
              <option value="strategy">Strategy</option>
              <option value="capital">Capital Allocation</option>
              <option value="engineering">Engineering</option>
              <option value="compliance">Compliance</option>
              <option value="policy">Government Policy</option>
            </select>
            <textarea
              value={decSummary}
              onChange={(e) => setDecSummary(e.target.value)}
              rows={3}
              placeholder="Decision rationale and owner…"
              className="w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-xs text-[#111318] focus:border-[#F26522] focus:outline-none"
            />
            <button
              type="button"
              disabled={!decTitle.trim() || !decSummary.trim()}
              onClick={() => void handleCreateDecision()}
              className="w-full h-10 rounded-lg bg-[#F26522] hover:bg-[#DC5416] disabled:opacity-45 text-white text-xs font-semibold"
            >
              Save Decision
            </button>
          </div>

          <div className="lg:col-span-8 rounded-xl border border-[#E5E7EB] bg-white p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-[#111318]">Decision Log</h2>
              <select
                value={decFilter}
                onChange={(e) => setDecFilter(e.target.value as StoredDecision['category'] | 'all')}
                className="rounded-lg border border-[#D1D5DB] bg-white px-2.5 py-1.5 text-xs text-[#111318]"
              >
                <option value="all">All Categories</option>
                <option value="strategy">Strategy</option>
                <option value="capital">Capital</option>
                <option value="engineering">Engineering</option>
                <option value="compliance">Compliance</option>
                <option value="policy">Policy</option>
              </select>
            </div>
            {filteredDecisions.length === 0 ? (
              <div className="py-12 text-center text-sm text-[#6B7280]">
                No decisions logged yet for this category.
              </div>
            ) : (
              <div className="divide-y divide-[#F0F1F4]">
                {filteredDecisions.map((dec) => (
                  <div key={dec.id} className="py-4 flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="text-xs font-medium text-[#F26522] capitalize">
                        {dec.category} · {dec.status}
                      </div>
                      <div className="text-sm font-medium text-[#111318]">{dec.title}</div>
                      <p className="text-xs text-[#4B5563] leading-relaxed">{dec.summary}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {dec.status !== 'archived' && (
                        <button
                          type="button"
                          onClick={() => {
                            const nextStatus = dec.status === 'open' ? 'approved' : 'archived';
                            void updateUserDecisionStatus(user.uid, dec.id, nextStatus)
                              .then(() =>
                                logUserActivity(user.uid, {
                                  area: 'decisions',
                                  action:
                                    nextStatus === 'approved'
                                      ? 'Approved decision'
                                      : 'Archived decision',
                                  detail: dec.title,
                                })
                              )
                              .then(loadWorkspaceData);
                          }}
                          className="px-3 py-1.5 rounded-lg border border-[#D1D5DB] bg-white hover:bg-[#F3F4F6] text-xs font-medium text-[#111318] whitespace-nowrap"
                        >
                          {dec.status === 'open' ? 'Approve' : 'Archive'}
                        </button>
                      )}
                      <button
                        type="button"
                        aria-label={`Delete decision ${dec.title}`}
                        onClick={() =>
                          setConfirmState({
                            title: `Delete "${dec.title}"?`,
                            description: 'This permanently deletes the decision entry.',
                            confirmLabel: 'Delete',
                            onConfirm: async () => {
                              await deleteUserDecision(user.uid, dec.id);
                              await logUserActivity(user.uid, {
                                area: 'decisions',
                                action: 'Deleted decision',
                                detail: dec.title,
                              });
                              await loadWorkspaceData();
                            },
                          })
                        }
                        className="p-1.5 rounded-lg border border-[#D1D5DB] text-[#4B5563] hover:text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {hasWorkspaceAccess && section === 'automations' && (
        <AutomationsTab
          automations={automations}
          runningId={runningAutoId}
          onCreate={async (rule) => {
            await createUserAutomation(user.uid, rule);
            await logUserActivity(user.uid, {
              area: 'automations',
              action: 'Created workflow rule',
              detail: rule.name,
            });
            await loadWorkspaceData();
          }}
          onToggle={async (id, enabled) => {
            await toggleUserAutomation(user.uid, id, enabled);
            await loadWorkspaceData();
          }}
          onRun={handleRunAutomation}
          onDelete={(rule) =>
            setConfirmState({
              title: `Delete "${rule.name}"?`,
              description: 'This removes the rule and its saved output.',
              confirmLabel: 'Delete Rule',
              onConfirm: async () => {
                await deleteUserAutomation(user.uid, rule.id);
                await logUserActivity(user.uid, {
                  area: 'automations',
                  action: 'Deleted workflow rule',
                  detail: rule.name,
                });
                await loadWorkspaceData();
              },
            })
          }
        />
      )}

      {section === 'billing' && (
        <WorkspaceBillingTab
          settings={orgSettings}
          userEmail={user.email}
          deals={deals}
          formsCount={formsRegistry.length}
          automationsCount={automations.length}
          activityCount={activityEvents.length}
          demoRequests={demoRequests}
          onOpenCheckout={(plan, cycle, seats) => onOpenCheckout?.(plan, cycle, seats)}
          onConvertLeadToDeal={async (lead) => {
            await createUserDeal(user.uid, {
              company: lead.company,
              contactName: `${lead.fullName} (${lead.workEmail})`,
              ventureNumber: 26,
              stage: 'prospect',
              valueMillions: 1,
              notes: `Inbound onboarding request · Team ${lead.teamSize} · ${lead.useCase}`,
            });
            await logUserActivity(user.uid, {
              area: 'crm',
              action: 'Converted onboarding lead',
              detail: `${lead.company} (${lead.workEmail}) added to CRM pipeline`,
            });
            onDismissDemoRequest?.(lead.id);
            await loadWorkspaceData();
          }}
          onDismissLead={(leadId) => onDismissDemoRequest?.(leadId)}
        />
      )}

      {hasWorkspaceAccess && section === 'activity' && (
        <ActivityTab
          events={activityEvents}
          onDelete={(ev) =>
            setConfirmState({
              title: 'Remove activity event?',
              description: `Delete "${ev.action}" from your activity log?`,
              confirmLabel: 'Delete Entry',
              onConfirm: async () => {
                await deleteUserActivityEvent(user.uid, ev.id);
                await loadWorkspaceData();
              },
            })
          }
        />
      )}

      {hasWorkspaceAccess && section === 'settings' && (
        <OrgSettingsTab
          settings={orgSettings}
          onSave={async (next) => {
            await saveWorkspaceSettings(user.uid, next, settingsExisted);
            setSettingsExisted(true);
            setOrgSettings(next);
            await logUserActivity(user.uid, {
              area: 'settings',
              action: 'Updated organization settings',
              detail: `${next.orgName} (${next.planTier} · ${next.billingCycle}, ${next.seatCount} seats)`,
            });
            await loadWorkspaceData();
          }}
          onExportBackup={handleExportWorkspaceJson}
        />
      )}

      {/* Edit Deal Modal */}
      {editingDeal && (
        <div
          className="fixed inset-0 z-50 bg-[#111318]/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Edit deal ${editingDeal.company}`}
          onClick={() => setEditingDeal(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-md w-full rounded-xl border border-[#E5E7EB] bg-white p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#111318]">Edit CRM Deal</h3>
              <button
                type="button"
                aria-label="Close edit deal dialog"
                onClick={() => setEditingDeal(null)}
                className="p-1 rounded-md text-[#6B7280] hover:text-[#111318]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <label className="block font-medium text-[#374151]">
                Organization name
                <input
                  type="text"
                  value={editingDeal.company}
                  onChange={(e) => setEditingDeal({ ...editingDeal, company: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-xs text-[#111318] focus:border-[#F26522] focus:outline-none"
                />
              </label>
              <label className="block font-medium text-[#374151]">
                Contact name
                <input
                  type="text"
                  value={editingDeal.contactName}
                  onChange={(e) => setEditingDeal({ ...editingDeal, contactName: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-xs text-[#111318] focus:border-[#F26522] focus:outline-none"
                />
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                <label className="block font-medium text-[#374151]">
                  Value ($M)
                  <input
                    type="number"
                    min={0}
                    value={editingDeal.valueMillions}
                    onChange={(e) =>
                      setEditingDeal({ ...editingDeal, valueMillions: Number(e.target.value) || 0 })
                    }
                    className="mt-1 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-xs font-mono text-[#111318] focus:border-[#F26522] focus:outline-none"
                  />
                </label>
                <label className="block font-medium text-[#374151]">
                  Stage
                  <select
                    value={editingDeal.stage}
                    onChange={(e) =>
                      setEditingDeal({
                        ...editingDeal,
                        stage: e.target.value as StoredDeal['stage'],
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-[#D1D5DB] bg-white px-2.5 py-2 text-xs text-[#111318]"
                  >
                    <option value="prospect">Prospect</option>
                    <option value="diligence">Diligence</option>
                    <option value="negotiation">Negotiation</option>
                    <option value="closed">Closed</option>
                  </select>
                </label>
              </div>
              <label className="block font-medium text-[#374151]">
                Notes
                <textarea
                  rows={3}
                  value={editingDeal.notes}
                  onChange={(e) => setEditingDeal({ ...editingDeal, notes: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-xs text-[#111318] focus:border-[#F26522] focus:outline-none"
                />
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setEditingDeal(null)}
                className="px-4 py-2 rounded-lg border border-[#D1D5DB] text-xs font-medium text-[#111318] hover:bg-[#F3F4F6]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={savingDealEdit || !editingDeal.company.trim()}
                onClick={() => void handleSaveDealEdit()}
                className="px-4 py-2 rounded-lg bg-[#F26522] hover:bg-[#DC5416] disabled:opacity-50 text-xs font-semibold text-white"
              >
                {savingDealEdit ? 'Saving…' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Confirmation Modal */}
      {confirmState && (
        <div
          className="fixed inset-0 z-50 bg-[#111318]/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={confirmState.title}
        >
          <div className="max-w-md w-full rounded-xl border border-[#E5E7EB] bg-white p-6 space-y-4 shadow-xl">
            <h3 className="text-lg font-semibold text-[#111318]">{confirmState.title}</h3>
            <p className="text-sm text-[#4B5563] leading-relaxed">{confirmState.description}</p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmState(null)}
                className="px-4 py-2 rounded-lg border border-[#D1D5DB] text-xs font-medium text-[#111318] hover:bg-[#F3F4F6]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const action = confirmState.onConfirm;
                  setConfirmState(null);
                  void action();
                }}
                className="px-4 py-2 rounded-lg bg-[#F26522] hover:bg-[#DC5416] text-xs font-semibold text-white"
              >
                {confirmState.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
