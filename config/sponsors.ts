export type SponsorTier = "legendary" | "featured" | "partner" | "builder";

const TIER_RANK: Record<SponsorTier, number> = {
  legendary: 0,
  featured: 1,
  partner: 2,
  builder: 3,
};

export type SponsorPlacement = "landing" | "docs";

const TIER_PLACEMENTS: Record<SponsorTier, SponsorPlacement[]> = {
  legendary: ["landing", "docs"],
  featured: ["landing", "docs"],
  partner: [],
  builder: [],
};

export type Sponsor = {
  id: string;
  name: string;
  /** Optional visible label rendered under the logo. Skipped when absent. */
  displayName?: string;
  logoUrl: string;
  /**
   * Logo for the landing strip in dark mode. Without it the strip inverts
   * `logoUrl`, which is right for black wordmarks but turns brand colors into
   * their opposites. The docs card, the sponsors page and the README pick up
   * a `-dark` file next to the logo on their own.
   */
  darkLogoUrl?: string;
  website: string;
  tier: SponsorTier;
  /** Default 1. Manually tweak to fix logos that look too small or too big. */
  logoScale?: number;
  /** Optional Tailwind classes for fine-tuning a specific logo. */
  customStyles?: string;
  isPaste?: boolean; // Whether this sponsor is from our Paste integration. Used to add a "via Paste" badge on the frontend.
  placements?: SponsorPlacement[];
  layout?: "row" | "col";
  /** Past sponsors move to the wall of love and drop out of tiers and placements. */
  isFormer?: boolean;
};

export const sponsors: Sponsor[] = (
  [
    {
      id: "neon",
      name: "Neon",
      logoUrl: "/sponsors/neon.svg",
      website:
        "https://neon.com/?utm_source=remocn&utm_medium=sponsor&utm_campaign=remocn_sponsors_page",
      tier: "legendary",
      customStyles: "opacity-90 max-w-full",
      isPaste: false,
    },
    {
      id: "remotion",
      name: "Remotion",
      logoUrl: "/sponsors/remotion.png",
      darkLogoUrl: "/sponsors/remotion-dark.png",
      website:
        "https://www.remotion.dev/?utm_source=remocn&utm_medium=sponsor&utm_campaign=remocn_sponsors_page",
      tier: "featured",
      isPaste: false,
    },
    {
      id: "launchfast",
      name: "LaunchFast",
      displayName: "LaunchFast",
      logoUrl: "/sponsors/launchfast.png",
      website:
        "https://www.launchfa.st/?utm_source=remocn&utm_medium=sponsor&utm_campaign=remocn_sponsors_page",
      tier: "featured",
      customStyles: "opacity-100 grayscale-0 dark:[filter:invert(1)]",
      isPaste: false,
      layout: "row",
      placements: [],
    },
    {
      id: "aceternity",
      name: "Aceternity UI",
      displayName: "Aceternity UI",
      logoUrl: "/sponsors/aceternity.svg",
      website:
        "https://ui.aceternity.com/?utm_source=remocn&utm_medium=sponsor&utm_campaign=remocn_sponsors_page",
      tier: "featured",
      customStyles: "opacity-90",
      isPaste: false,
      layout: "row",
      placements: [],
    },
    {
      id: "vidrush",
      name: "VidRush",
      logoUrl: "/sponsors/vidrush.png",
      website:
        "https://vidrush.ai/?utm_source=remocn&utm_medium=sponsor&utm_campaign=remocn_sponsors_page",
      tier: "featured",
      customStyles: "opacity-90 max-w-full",
      isPaste: false,
      placements: [],
    },
    {
      id: "21st",
      name: "21st.dev",
      logoUrl: "/sponsors/21st.svg",
      website:
        "https://21st.dev/?utm_source=remocn&utm_medium=sponsor&utm_campaign=remocn_sponsors_page",
      tier: "partner",
      customStyles: "opacity-90 max-w-full",
      isPaste: false,
      placements: ["landing", "docs"],
    },
    {
      id: "reactbits",
      name: "React Bits",
      logoUrl: "/sponsors/reactbits.svg",
      website:
        "https://pro.reactbits.dev/?utm_source=remocn&utm_medium=sponsor&utm_campaign=remocn_sponsors_page",
      tier: "partner",
      customStyles: "opacity-90 max-w-full",
      isPaste: false,
      placements: ["landing", "docs"],
    },
    {
      id: "reui",
      name: "ReUI",
      logoUrl: "/sponsors/reui.svg",
      website:
        "https://reui.io/?utm_source=remocn&utm_medium=sponsor&utm_campaign=remocn_sponsors_page",
      tier: "partner",
      customStyles: "opacity-90 max-w-full",
      isPaste: false,
      placements: ["landing", "docs"],
    },
    {
      id: "shadcnblocks",
      name: "Shadcnblocks.com",
      logoUrl: "/sponsors/shadcnblocks.svg",
      website:
        "https://shadcnblocks.com/?utm_source=remocn&utm_medium=sponsor&utm_campaign=remocn_sponsors_page",
      tier: "partner",
      logoScale: 1.2,
      customStyles: "opacity-90",
      isPaste: false,
      placements: ["landing", "docs"],
    },
    {
      id: "shieldcn",
      name: "shieldcn",
      displayName: "shieldcn",
      logoUrl: "/sponsors/shieldcn.svg",
      website:
        "https://shieldcn.dev/?utm_source=remocn&utm_medium=sponsor&utm_campaign=remocn_sponsors_page",
      tier: "partner",
      customStyles: "opacity-90",
      isPaste: false,
      layout: "row",
      isFormer: true,
    },
    // Paste:
    {
      id: "efferd",
      name: "Efferd",
      logoUrl: "/sponsors/efferd.svg",
      website:
        "https://efferd.com/?utm_source=remocn&utm_medium=sponsor&utm_campaign=remocn_sponsors_page",
      tier: "partner",
      logoScale: 1.2,
      customStyles: "opacity-90",
      isPaste: true,
    },
    {
      id: "shadcnstudio",
      name: "ShadcnStudio",
      logoUrl:
        "https://cdn.shadcnstudio.com/ss-assets/marketing/shadcn-studio-logos/shadcn-studio-light-full-logo.png",
      website:
        "https://shadcnstudio.com/?utm_source=remocn&utm_medium=sponsor&utm_campaign=remocn_sponsors_page",
      tier: "builder",
      logoScale: 1.2,
      customStyles: "invert opacity-90 h-8",
      isPaste: true,
    },
    {
      id: "shadcnspace",
      name: "ShadcnSpace",
      logoUrl: "https://shadcnspace.com/images/logo/shadcnspace.svg",
      website:
        "https://shadcnspace.com/?utm_source=remocn&utm_medium=sponsor&utm_campaign=remocn_sponsors_page",
      tier: "builder",
      logoScale: 1.2,
      customStyles: "grayscale invert opacity-90 h-8",
      isPaste: true,
    },
    {
      id: "ln",
      name: "ln",
      displayName: "LN",
      logoUrl: "/sponsors/ln.jpg",
      website:
        "https://pro.lndevui.com/?utm_source=remocn&utm_medium=sponsor&utm_campaign=remocn_sponsors_page",
      tier: "builder",
      customStyles:
        "rounded-full opacity-100 grayscale-0 dark:[filter:none] outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10",
      isPaste: false,
      isFormer: true,
    },
    {
      id: "justin",
      name: "Justin",
      displayName: "Justin",
      logoUrl: "/sponsors/justin.jpg",
      website:
        "https://shieldcn.dev/?utm_source=remocn&utm_medium=sponsor&utm_campaign=remocn_sponsors_page",
      tier: "builder",
      customStyles:
        "rounded-full opacity-100 grayscale-0 dark:[filter:none] outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10",
      isPaste: false,
      isFormer: true,
    },
    {
      id: "orcdev",
      name: "OrcDev",
      displayName: "OrcDev",
      logoUrl: "/sponsors/orcdev.jpg",
      website:
        "https://www.8bitcn.com/?utm_source=remocn&utm_medium=sponsor&utm_campaign=remocn_sponsors_page",
      tier: "builder",
      customStyles:
        "rounded-full opacity-100 grayscale-0 dark:[filter:none] outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10",
      isPaste: false,
    },
    {
      id: "canadian-ai",
      name: "Canadian AI",
      displayName: "Canadian AI",
      logoUrl: "/sponsors/canadian-ai.svg",
      website:
        "https://www.canadian-ai.ca/?utm_source=remocn&utm_medium=sponsor&utm_campaign=remocn_sponsors_page",
      tier: "partner",
      customStyles: "opacity-90",
      isPaste: false,
      layout: "row",
      isFormer: true,
    },
    {
      id: "shadcnuikit",
      name: "Shadcn UI Kit",
      logoUrl: "/sponsors/shadcnuikit.svg",
      website:
        "https://shadcnuikit.com/?utm_source=remocn&utm_medium=sponsor&utm_campaign=remocn_sponsors_page",
      tier: "partner",
      logoScale: 1,
      customStyles:
        "opacity-100 grayscale-0 dark:[filter:invert(1)] dark:group-hover:[filter:invert(1)]",
      isPaste: false,
      placements: ["landing", "docs"],
      layout: "row",
    },
    {
      id: "reactvideoeditor",
      name: "React Video Editor",
      logoUrl: "/sponsors/reactvideoeditor.svg",
      website:
        "https://reactvideoeditor.com/?utm_source=remocn&utm_medium=sponsor&utm_campaign=remocn_sponsors_page",
      tier: "partner",
      logoScale: 0.85,
      customStyles: "opacity-90 max-w-full",
      isPaste: false,
    },
  ] satisfies Sponsor[]
).filter((sponsor) => !sponsor.isPaste);

export const activeSponsors: Sponsor[] = sponsors.filter(
  (sponsor) => !sponsor.isFormer,
);

export const formerSponsors: Sponsor[] = sponsors.filter(
  (sponsor) => sponsor.isFormer,
);

function getSponsorsFor(placement: SponsorPlacement): Sponsor[] {
  return activeSponsors
    .filter((sponsor) =>
      (sponsor.placements ?? TIER_PLACEMENTS[sponsor.tier]).includes(placement),
    )
    .sort((a, b) => TIER_RANK[a.tier] - TIER_RANK[b.tier]);
}

/** Empty "Your logo here" slots in the landing carousel, linking to /sponsors. */
export const OPEN_SPONSOR_SLOTS = 3;

export type OpenSponsorSlot = { id: string; open: true };

export function openSponsorSlots(): OpenSponsorSlot[] {
  return Array.from({ length: OPEN_SPONSOR_SLOTS }, (_, index) => ({
    id: `open-slot-${index + 1}`,
    open: true,
  }));
}

export function getLandingSponsors(): Sponsor[] {
  return getSponsorsFor("landing");
}

export function getDocsSponsors(): Sponsor[] {
  return getSponsorsFor("docs");
}

export type Tier = {
  id: "builder" | "partner" | "featured";
  price: number;
  name: string;
  tagline: string;
  perks: string[];
  highlighted: boolean;
  badge?: string;
  /** Creem checkout for the monthly subscription. */
  monthlyUrl: string;
};

export const tiers: Tier[] = [
  {
    id: "builder",
    price: 20,
    name: "Builder",
    tagline: "Start here",
    perks: ["Your name in the repository README"],
    highlighted: false,
    monthlyUrl: "https://www.creem.io/payment/prod_6fpKhXCzk9KkbA4FSUzGIU",
  },
  {
    id: "partner",
    price: 50,
    name: "Partner",
    tagline: "Power the project",
    perks: [
      "Everything in Builder",
      "Your logo on the Sponsors page",
      "Priority on feature requests",
      "Direct line to the maintainers",
    ],
    highlighted: false,
    monthlyUrl: "https://www.creem.io/payment/prod_6tdCLqKgSA14P0IEVZ2GaG",
  },
  {
    id: "featured",
    price: 150,
    name: "Featured",
    tagline: "Own the top spot",
    perks: [
      "Everything in Partner",
      "Your logo on the Remocn landing page",
      "Your logo in the docs sidebar",
    ],
    highlighted: true,
    badge: "Front page",
    monthlyUrl: "https://www.creem.io/payment/prod_1PtwNGZVHfXZgChBSCwmJA",
  },
];

export type OneTimeTier = {
  name: string;
  tagline: string;
  perks: string[];
  /** Creem checkout where the sponsor picks the amount. */
  checkoutUrl: string;
};

export const oneTimeTier: OneTimeTier = {
  name: "One-time",
  tagline: "Pay what you want, once",
  perks: [
    "Everything in Builder",
    "Larger amounts can earn more, we'll reach out",
  ],
  checkoutUrl: "https://www.creem.io/payment/prod_6Cji8mKQrBguhRnNV3HXgm",
};
