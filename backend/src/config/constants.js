export const ISSUE_STATUS = {
  REPORTED: 'Reported',
  VERIFIED: 'Verified',
  ASSIGNED: 'Assigned',
  IN_PROGRESS: 'In Progress',
  RESOLVED: 'Resolved',
  REJECTED: 'Rejected',
};

export const ISSUE_STATUS_VALUES = Object.values(ISSUE_STATUS);

export const UNRESOLVED_STATUSES = [
  ISSUE_STATUS.REPORTED,
  ISSUE_STATUS.VERIFIED,
  ISSUE_STATUS.ASSIGNED,
  ISSUE_STATUS.IN_PROGRESS,
];

// Allowed status transitions enforced on the backend
export const ALLOWED_STATUS_TRANSITIONS = {
  [ISSUE_STATUS.REPORTED]: [ISSUE_STATUS.VERIFIED, ISSUE_STATUS.REJECTED],
  [ISSUE_STATUS.VERIFIED]: [ISSUE_STATUS.ASSIGNED, ISSUE_STATUS.IN_PROGRESS, ISSUE_STATUS.REJECTED],
  [ISSUE_STATUS.ASSIGNED]: [ISSUE_STATUS.IN_PROGRESS, ISSUE_STATUS.RESOLVED, ISSUE_STATUS.REJECTED],
  [ISSUE_STATUS.IN_PROGRESS]: [ISSUE_STATUS.RESOLVED, ISSUE_STATUS.REJECTED],
  [ISSUE_STATUS.RESOLVED]: [],
  [ISSUE_STATUS.REJECTED]: [],
};

export const ISSUE_PRIORITY = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  CRITICAL: 'Critical',
};

export const ISSUE_PRIORITY_VALUES = Object.values(ISSUE_PRIORITY);

export const ISSUE_SEVERITY = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  CRITICAL: 'Critical',
};

export const ISSUE_SEVERITY_VALUES = Object.values(ISSUE_SEVERITY);

export const USER_ROLES = {
  ADMIN: 'admin',
  SUPER_ADMIN: 'super_admin',
  MODERATOR: 'moderator',
};

export const INITIAL_CATEGORIES = [
  {
    name: 'Electricity & Lighting',
    slug: 'electricity-lighting',
    description: 'Streetlights, exposed wires, damaged poles, and public electrical infrastructure.',
    icon: 'Zap',
    color: '#eab308',
    defaultSeverity: 'High',
    subcategories: [
      { name: 'Broken streetlights', slug: 'broken-streetlights', defaultSeverity: 'Medium' },
      { name: 'Exposed electrical wires', slug: 'exposed-electrical-wires', defaultSeverity: 'Critical' },
      { name: 'Damaged electric poles', slug: 'damaged-electric-poles', defaultSeverity: 'High' },
      { name: 'Public electrical infrastructure issues', slug: 'public-electrical-infrastructure', defaultSeverity: 'High' },
    ],
  },
  {
    name: 'Roads & Transportation',
    slug: 'roads-transportation',
    description: 'Potholes, damaged roads, blockages, waterlogging, footpaths, and traffic signals.',
    icon: 'Construction',
    color: '#f97316',
    defaultSeverity: 'Medium',
    subcategories: [
      { name: 'Potholes', slug: 'potholes', defaultSeverity: 'Medium' },
      { name: 'Damaged roads', slug: 'damaged-roads', defaultSeverity: 'High' },
      { name: 'Road blockages', slug: 'road-blockages', defaultSeverity: 'High' },
      { name: 'Waterlogging', slug: 'waterlogging', defaultSeverity: 'Medium' },
      { name: 'Damaged footpaths', slug: 'damaged-footpaths', defaultSeverity: 'Low' },
      { name: 'Traffic signal issues', slug: 'traffic-signal-issues', defaultSeverity: 'Critical' },
    ],
  },
  {
    name: 'Waste Management & Sanitation',
    slug: 'waste-management-sanitation',
    description: 'Garbage dumping, overflowing bins, waste accumulation, and sanitation concerns.',
    icon: 'Trash2',
    color: '#10b981',
    defaultSeverity: 'Medium',
    subcategories: [
      { name: 'Garbage dumping', slug: 'garbage-dumping', defaultSeverity: 'Medium' },
      { name: 'Overflowing garbage bins', slug: 'overflowing-garbage-bins', defaultSeverity: 'Medium' },
      { name: 'Waste accumulation', slug: 'waste-accumulation', defaultSeverity: 'Medium' },
      { name: 'Drainage blockage', slug: 'drainage-blockage', defaultSeverity: 'High' },
      { name: 'Public sanitation issues', slug: 'public-sanitation-issues', defaultSeverity: 'High' },
    ],
  },
  {
    name: 'Water Supply & Drainage',
    slug: 'water-supply-drainage',
    description: 'Water leakage, broken pipelines, supply disruption, sewage overflow, and flooding.',
    icon: 'Droplets',
    color: '#0ea5e9',
    defaultSeverity: 'High',
    subcategories: [
      { name: 'Water leakage', slug: 'water-leakage', defaultSeverity: 'Medium' },
      { name: 'Broken pipelines', slug: 'broken-pipelines', defaultSeverity: 'High' },
      { name: 'Water supply disruption', slug: 'water-supply-disruption', defaultSeverity: 'High' },
      { name: 'Sewage overflow', slug: 'sewage-overflow', defaultSeverity: 'Critical' },
      { name: 'Flooding', slug: 'flooding', defaultSeverity: 'Critical' },
    ],
  },
  {
    name: 'Public Infrastructure',
    slug: 'public-infrastructure',
    description: 'Damaged public property, bus stops, benches, parks, and public facilities.',
    icon: 'Building2',
    color: '#6366f1',
    defaultSeverity: 'Low',
    subcategories: [
      { name: 'Damaged public property', slug: 'damaged-public-property', defaultSeverity: 'Medium' },
      { name: 'Broken bus stops', slug: 'broken-bus-stops', defaultSeverity: 'Medium' },
      { name: 'Damaged benches', slug: 'damaged-benches', defaultSeverity: 'Low' },
      { name: 'Public park maintenance', slug: 'public-park-maintenance', defaultSeverity: 'Low' },
      { name: 'Other public facility issues', slug: 'other-public-facility-issues', defaultSeverity: 'Low' },
    ],
  },
  {
    name: 'Environment & Public Safety',
    slug: 'environment-public-safety',
    description: 'Fallen trees, open manholes, hazardous conditions, and environmental concerns.',
    icon: 'ShieldAlert',
    color: '#ef4444',
    defaultSeverity: 'Critical',
    subcategories: [
      { name: 'Fallen trees', slug: 'fallen-trees', defaultSeverity: 'High' },
      { name: 'Open manholes', slug: 'open-manholes', defaultSeverity: 'Critical' },
      { name: 'Hazardous public conditions', slug: 'hazardous-public-conditions', defaultSeverity: 'Critical' },
      { name: 'Environmental concerns', slug: 'environmental-concerns', defaultSeverity: 'Medium' },
    ],
  },
  {
    name: 'Other Issues',
    slug: 'other-issues',
    description: 'Miscellaneous civic and community issues not covered by other categories.',
    icon: 'HelpCircle',
    color: '#64748b',
    defaultSeverity: 'Low',
    subcategories: [
      { name: 'General civic issue', slug: 'general-civic-issue', defaultSeverity: 'Low' },
    ],
  },
];
