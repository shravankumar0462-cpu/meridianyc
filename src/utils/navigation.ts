export type PrimaryNavId =
  | 'overview'
  | 'discover'
  | 'founder-fit'
  | 'validate'
  | 'experiments'
  | 'decisions'
  | 'reports'
  | 'settings';

export type DiscoverSubTab = 'library' | 'pulse' | 'arena' | 'orbital' | 'advisor';

export type LegacyViewId =
  | 'overview'
  | 'arena'
  | 'pulse'
  | 'ventures'
  | 'orbital'
  | 'ai'
  | 'workspace';

export type AnyRouteId = PrimaryNavId | LegacyViewId;

export interface PrimaryNavItem {
  id: PrimaryNavId;
  label: string;
  description: string;
}

export const PRIMARY_NAV_ITEMS: readonly PrimaryNavItem[] = [
  {
    id: 'overview',
    label: 'Overview',
    description: 'Home, workflow, decision walkthrough, pricing, and FAQ',
  },
  {
    id: 'discover',
    label: 'Discover opportunities',
    description: 'Startup library, Founder Pulse, Arena, spatial map, and advisor',
  },
  {
    id: 'founder-fit',
    label: 'Founder fit',
    description: 'Formula-documented Founder Fit Engine and 30-day validation plan',
  },
  {
    id: 'validate',
    label: 'Validate an idea',
    description: 'Google Forms intake and CRM customer discovery pipeline',
  },
  {
    id: 'experiments',
    label: 'Experiments',
    description: '18 validation milestones and repeatable workflow rules',
  },
  {
    id: 'decisions',
    label: 'Decision journal',
    description: 'Dated Go, Narrow, and Pause records with activity trail',
  },
  {
    id: 'reports',
    label: 'Reports',
    description: 'Founder progress report, sample decision brief, and exports',
  },
  {
    id: 'settings',
    label: 'Settings and billing',
    description: 'Organization settings, account privacy, and plan quotes',
  },
] as const;

export const DISCOVER_SUB_TABS: ReadonlyArray<{ id: DiscoverSubTab; label: string }> = [
  { id: 'library', label: 'Research library' },
  { id: 'pulse', label: 'Founder Pulse' },
  { id: 'arena', label: 'Arena' },
  { id: 'orbital', label: 'Spatial map' },
  { id: 'advisor', label: 'Advisor' },
] as const;

export interface ResolvedRoute {
  primary: PrimaryNavId;
  discoverTab?: DiscoverSubTab;
  workspaceTab?: 'forms' | 'crm' | 'decisions' | 'automations' | 'activity' | 'billing' | 'settings';
}

export function resolveRoute(raw: string | null | undefined): ResolvedRoute {
  switch (raw) {
    case 'discover':
      return { primary: 'discover' };
    case 'ventures':
      return { primary: 'discover', discoverTab: 'library' };
    case 'pulse':
      return { primary: 'discover', discoverTab: 'pulse' };
    case 'arena':
      return { primary: 'discover', discoverTab: 'arena' };
    case 'orbital':
      return { primary: 'discover', discoverTab: 'orbital' };
    case 'ai':
      return { primary: 'discover', discoverTab: 'advisor' };
    case 'founder-fit':
      return { primary: 'founder-fit' };
    case 'validate':
      return { primary: 'validate', workspaceTab: 'forms' };
    case 'workspace':
      return { primary: 'validate', workspaceTab: 'forms' };
    case 'experiments':
      return { primary: 'experiments' };
    case 'decisions':
      return { primary: 'decisions', workspaceTab: 'decisions' };
    case 'reports':
      return { primary: 'reports' };
    case 'settings':
      return { primary: 'settings', workspaceTab: 'settings' };
    case 'billing':
      return { primary: 'settings', workspaceTab: 'billing' };
    case 'overview':
    default:
      return { primary: 'overview' };
  }
}

export function mapPrimaryToGuideView(primary: PrimaryNavId, discoverTab: DiscoverSubTab): LegacyViewId {
  if (primary === 'overview') return 'overview';
  if (primary === 'discover') {
    if (discoverTab === 'pulse') return 'pulse';
    if (discoverTab === 'arena') return 'arena';
    if (discoverTab === 'orbital') return 'orbital';
    if (discoverTab === 'advisor') return 'ai';
    return 'ventures';
  }
  return 'workspace';
}

export function isPrimaryNavId(value: string): value is PrimaryNavId {
  return PRIMARY_NAV_ITEMS.some((item) => item.id === value);
}
