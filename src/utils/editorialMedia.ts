import type { DivisionId } from '../data/ventures';

export interface EditorialImageAsset {
  src: string;
  alt: string;
  caption?: string;
}

/**
 * Verified local editorial photography generated and bundled under /src/assets/images/.
 * Zero external fragile URLs; every asset harmonizes with warm ivory (#F7F6F1),
 * deep ink (#172321), teal (#24786A), and muted amber (#B97945).
 */
export const EDITORIAL_MEDIA = {
  heroStudio: {
    src: '/src/assets/images/meridian_ivory_hero_1798552999495.jpg',
    alt: 'Sunlit minimalist research library with pale oak worktable, teal linen notebooks, and amber ceramic cup',
    caption: 'Calm research studio built for methodical evaluation.',
  },
  problemDesk: {
    src: '/src/assets/images/problem_scattered_desk_1798553003084.jpg',
    alt: 'Overhead view of scattered research charts, index cards, and sticky notes across an oak desk',
    caption: 'Before structure: notes, links, and estimates compete without context.',
  },
  decisionLedger: {
    src: '/src/assets/images/decision_ledger_studio_1798553002068.jpg',
    alt: 'Open teal clothbound decision journal, fountain pen, and tied brief folders on warm ivory stone',
    caption: 'Every assumption, change, and rationale preserved across review cycles.',
  },
  evidenceArchive: {
    src: '/src/assets/images/evidence_archive_flatlay_1798553000339.jpg',
    alt: 'Flat-lay of organized sage-green and ivory archival folders, brass clips, magnifying glass, and index cards',
    caption: 'Four distinct labels separate primary sources from assumptions and unknowns.',
  },
  soloFounder: {
    src: '/src/assets/images/solo_founder_desk_1798553004528.jpg',
    alt: 'Solo founder sketching validation strategy notes at a sunlit oak desk with olive branches and amber teapot',
    caption: 'One clear loop from shortlist to buyer conversations.',
  },
  smallTeams: {
    src: '/src/assets/images/pulse_founder_loft_1798394144580.jpg',
    alt: 'Small founding team collaborating inside a warm daylight studio loft',
    caption: 'Shared, inspectable evidence records for small evaluating teams.',
  },
  experimentsTable: {
    src: '/src/assets/images/experiments_field_notes_1798553033470.jpg',
    alt: 'Product team conducting customer discovery interviews at a bright wooden table with notebooks and water glasses',
    caption: 'Structured discovery conversations replace guesswork with dated observations.',
  },
  workflowDiscover: {
    src: '/src/assets/images/yc_founders_office_1798292532308.jpg',
    alt: 'Founders examining research briefs around a sunlit wooden office table',
  },
  workflowEvaluate: {
    src: '/src/assets/images/founder_reels_studio_bg_1798392724145.jpg',
    alt: 'Calm studio desk overlooking the city skyline during strategic planning',
  },
  workflowValidate: {
    src: '/src/assets/images/yc_hardware_bench_1798292534664.jpg',
    alt: 'Clean prototyping workbench set up for hands-on validation testing',
  },
  workflowExecute: {
    src: '/src/assets/images/yc_demo_day_hall_1798292533079.jpg',
    alt: 'Architectural timber presentation hall prepared for milestone reviews',
  },
  faqCampus: {
    src: '/src/assets/images/hero_yc_campus_1798292532558.jpg',
    alt: 'Architectural daylight courtyard and timber library facade',
    caption: 'Transparent scope, local-first previews, and isolated account records.',
  },
  pricingBackdrop: {
    src: '/src/assets/images/meridian_horizon_bg_1798394147987.jpg',
    alt: 'Sunlit architectural studio overlooking soft coastal horizon light',
  },
  finalCta: {
    src: '/src/assets/images/founder_reels_summit_bg_1798392724627.jpg',
    alt: 'Glass and timber atrium bathed in warm dusk light',
  },
  reportsPreview: {
    src: '/src/assets/images/pulse_biotech_lab_1798394146969.jpg',
    alt: 'Bright research laboratory bench symbolizing rigorous documentation',
  },
  settingsStudio: {
    src: '/src/assets/images/meridian_ambient_backdrop_1798392725265.jpg',
    alt: 'Minimal warm architectural interior texture in soft daylight',
  },
  serverInfra: {
    src: '/src/assets/images/yc_server_aisle_1798292535229.jpg',
    alt: 'Clean architectural server aisle representing structured software infrastructure',
  },
  futureRobotics: {
    src: '/src/assets/images/pulse_future_robotics_1798394146418.jpg',
    alt: 'Modern precision robotics research workspace',
  },
  spaceRobotics: {
    src: '/src/assets/images/division_robotics_fab_1798173556573.jpg',
    alt: 'Clean industrial robotics fabrication bay in diffused daylight',
  },
  floatingCompute: {
    src: '/src/assets/images/division_floating_dc_1798173557377.jpg',
    alt: 'Architectural industrial infrastructure surrounded by calm coastal light',
  },
  semiconductorWafer: {
    src: '/src/assets/images/division_semiconductor_wafer_1798173557631.jpg',
    alt: 'Precision silicon wafer inspected under neutral studio light',
  },
  orbitalHorizon: {
    src: '/src/assets/images/hero_meridian_orbital_1798173556587.jpg',
    alt: 'High-altitude horizon view representing long-range aerospace opportunities',
  },
} as const satisfies Record<string, EditorialImageAsset>;

/**
 * Pool of curated photos per venture division so cards in the Research Library
 * have varied, domain-authentic visuals without adjacent duplicate thumbnails.
 */
const DIVISION_MEDIA_POOLS: Record<DivisionId, EditorialImageAsset[]> = {
  'space-hardware': [
    EDITORIAL_MEDIA.spaceRobotics,
    EDITORIAL_MEDIA.orbitalHorizon,
    EDITORIAL_MEDIA.workflowValidate,
    EDITORIAL_MEDIA.futureRobotics,
  ],
  'defense-civic': [
    EDITORIAL_MEDIA.floatingCompute,
    EDITORIAL_MEDIA.faqCampus,
    EDITORIAL_MEDIA.workflowExecute,
  ],
  'ai-infra': [
    EDITORIAL_MEDIA.semiconductorWafer,
    EDITORIAL_MEDIA.serverInfra,
    EDITORIAL_MEDIA.workflowEvaluate,
  ],
  'finance-saas': [
    EDITORIAL_MEDIA.workflowDiscover,
    EDITORIAL_MEDIA.decisionLedger,
    EDITORIAL_MEDIA.evidenceArchive,
    EDITORIAL_MEDIA.heroStudio,
  ],
  'science-bio': [
    EDITORIAL_MEDIA.reportsPreview,
    EDITORIAL_MEDIA.semiconductorWafer,
    EDITORIAL_MEDIA.evidenceArchive,
  ],
  'consumer-edu': [
    EDITORIAL_MEDIA.soloFounder,
    EDITORIAL_MEDIA.smallTeams,
    EDITORIAL_MEDIA.experimentsTable,
    EDITORIAL_MEDIA.problemDesk,
  ],
};

export function getOpportunityImage(
  divisionId: DivisionId,
  ventureNumber: number
): EditorialImageAsset {
  const pool = DIVISION_MEDIA_POOLS[divisionId] ?? [EDITORIAL_MEDIA.heroStudio];
  const idx = Math.abs(Math.floor(ventureNumber)) % pool.length;
  return pool[idx];
}

export function getDivisionHeroImage(divisionId: DivisionId): EditorialImageAsset {
  const pool = DIVISION_MEDIA_POOLS[divisionId];
  return pool?.[0] ?? EDITORIAL_MEDIA.heroStudio;
}
