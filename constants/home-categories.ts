export const HOME_CATEGORIES = [
  {
    id: 'all', label: 'All', icon: '🏙️',
    gradientActive: ['#0A84FF', '#0060CC'] as const,
    gradientIdle:   ['#EFF6FF', '#DBEAFE'] as const,
  },
  {
    id: 'buy', label: 'Buy', icon: '🏠',
    gradientActive: ['#10B981', '#059669'] as const,
    gradientIdle:   ['#ECFDF5', '#D1FAE5'] as const,
  },
  {
    id: 'rent', label: 'Rent', icon: '🔑',
    gradientActive: ['#8B5CF6', '#7C3AED'] as const,
    gradientIdle:   ['#F5F3FF', '#EDE9FE'] as const,
  },
  {
    id: 'commercial', label: 'Commercial', icon: '🏢',
    gradientActive: ['#F59E0B', '#D97706'] as const,
    gradientIdle:   ['#FFFBEB', '#FEF3C7'] as const,
  },
  {
    id: 'plots', label: 'Plots', icon: '🌿',
    gradientActive: ['#06B6D4', '#0891B2'] as const,
    gradientIdle:   ['#ECFEFF', '#CFFAFE'] as const,
  },
  {
    id: 'new', label: 'New Build', icon: '🏗️',
    gradientActive: ['#EF4444', '#DC2626'] as const,
    gradientIdle:   ['#FEF2F2', '#FEE2E2'] as const,
  },
] as const;

export type HomeCategory = typeof HOME_CATEGORIES[number];

/** Labels shown in the listings section header based on active category */
export const SECTION_LABELS: Record<string, { title: string; sub: string }> = {
  all:        { title: 'All Listings',        sub: 'Browse all available properties'  },
  buy:        { title: 'Properties for Sale', sub: 'Ready to buy properties'          },
  rent:       { title: 'Properties for Rent', sub: 'Monthly rental listings'          },
  commercial: { title: 'Commercial Spaces',   sub: 'Offices, shops & warehouses'      },
  plots:      { title: 'Available Plots',     sub: 'Residential & commercial plots'   },
  new:        { title: 'New Build Projects',  sub: 'Brand new & under construction'   },
};
