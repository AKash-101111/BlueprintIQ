export interface Project {
  id: string;
  name: string;
  type: string;
  date: string;
  status: 'Completed' | 'Analyzing' | 'Pending';
  areaSqFt: number;
  builtUpSqFt: number;
  floors: number;
  confidenceScore: number;
  estimatedCost: number;
  durationMonths: number;
  image: string;
  role: string;
}

export interface MaterialItem {
  category: string;
  name: string;
  quantity: number;
  unit: string;
  rate: number;
  cost: number;
}

export interface CostCategory {
  name: string;
  cost: number;
  percentage: number;
  color: string;
}

export interface TimelineTask {
  id: string;
  name: string;
  startMonth: number;
  duration: number;
  progress: number;
  dependencies: string[];
}

export interface SustainabilityMetrics {
  greenScore: number; // 0 - 100
  solarReady: string; // High, Medium, Low
  carbonFootprint: number; // tons CO2/yr
  rainwaterHarvesting: string; // Yes / No
  ecoMaterialsPercent: number;
  energyRating: string; // A++, A+, A, etc.
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  time: string;
  type: 'info' | 'success' | 'warning';
}

export interface HistoryItem {
  id: string;
  projectName: string;
  action: string;
  time: string;
  user: string;
}

export const MOCK_PROJECTS: Project[] = [
  {
    id: 'proj-1',
    name: 'Eco-Vista Family Residence',
    type: '2-Story Villa',
    date: '2026-07-30',
    status: 'Completed',
    areaSqFt: 2400,
    builtUpSqFt: 3100,
    floors: 2,
    confidenceScore: 98,
    estimatedCost: 145000,
    durationMonths: 10,
    image: 'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=800&q=80',
    role: 'Home Owner'
  },
  {
    id: 'proj-2',
    name: 'Metropolitan Commercial Core',
    type: '3-Story Office Space',
    date: '2026-07-28',
    status: 'Completed',
    areaSqFt: 6200,
    builtUpSqFt: 7800,
    floors: 3,
    confidenceScore: 94,
    estimatedCost: 482000,
    durationMonths: 14,
    image: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=800&q=80',
    role: 'Architect'
  },
  {
    id: 'proj-3',
    name: 'Sunset Heights Duplex',
    type: 'Modern Duplex',
    date: '2026-07-29',
    status: 'Analyzing',
    areaSqFt: 1800,
    builtUpSqFt: 2200,
    floors: 2,
    confidenceScore: 91,
    estimatedCost: 98000,
    durationMonths: 8,
    image: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80',
    role: 'Civil Engineer'
  }
];

export const MOCK_MATERIALS: Record<string, MaterialItem[]> = {
  'proj-1': [
    // Structure & Masonry
    { category: 'Structure', name: 'Cement (OPC)', quantity: 850, unit: 'Bags', rate: 8.50, cost: 7225 },
    { category: 'Structure', name: 'Bricks (Red Clay)', quantity: 24000, unit: 'Pcs', rate: 0.15, cost: 3600 },
    { category: 'Structure', name: 'River Sand', quantity: 1800, unit: 'Cu.Ft', rate: 2.20, cost: 3960 },
    { category: 'Structure', name: 'Steel Rebar (TMT)', quantity: 4.8, unit: 'Tons', rate: 850.00, cost: 4080 },
    { category: 'Structure', name: 'Concrete Aggregates', quantity: 1400, unit: 'Cu.Ft', rate: 1.80, cost: 2520 },
    
    // Finishes
    { category: 'Finishes', name: 'Interior Paint (Low-VOC)', quantity: 18, unit: 'Gallons', rate: 45.00, cost: 810 },
    { category: 'Finishes', name: 'Exterior Weathercoat Paint', quantity: 12, unit: 'Gallons', rate: 55.00, cost: 660 },
    { category: 'Finishes', name: 'Porcelain Tiles (Living Area)', quantity: 1600, unit: 'Sq.Ft', rate: 4.50, cost: 7200 },
    { category: 'Finishes', name: 'Premium Hardwood Flooring', quantity: 1000, unit: 'Sq.Ft', rate: 8.00, cost: 8000 },
    
    // Openings & Fittings
    { category: 'Fittings', name: 'Solid Wood Doors', quantity: 8, unit: 'Pcs', rate: 350.00, cost: 2800 },
    { category: 'Fittings', name: 'Double-glazed UPVC Windows', quantity: 14, unit: 'Pcs', rate: 220.00, cost: 3080 },
    { category: 'Fittings', name: 'Tempered Glass Panels', quantity: 6, unit: 'Pcs', rate: 180.00, cost: 1080 },
    
    // Electrical & Plumbing
    { category: 'Electrical', name: 'Copper Wiring (Conduit)', quantity: 1200, unit: 'Meters', rate: 1.50, cost: 1800 },
    { category: 'Electrical', name: 'LED Downlights & Switches', quantity: 85, unit: 'Sets', rate: 15.00, cost: 1275 },
    { category: 'Plumbing', name: 'PEX Plumbing Pipes', quantity: 450, unit: 'Meters', rate: 3.20, cost: 1440 },
    { category: 'Plumbing', name: 'Premium Ceramic Sanitaryware', quantity: 4, unit: 'Sets', rate: 650.00, cost: 2600 },
    
    // Others
    { category: 'Others', name: 'Water Tank (1500L)', quantity: 1, unit: 'Unit', rate: 450.00, cost: 450 },
    { category: 'Others', name: 'Gypsum False Ceiling', quantity: 1200, unit: 'Sq.Ft', rate: 2.50, cost: 3000 }
  ],
  'proj-2': [
    { category: 'Structure', name: 'Cement (OPC)', quantity: 2600, unit: 'Bags', rate: 8.50, cost: 22100 },
    { category: 'Structure', name: 'Steel Rebar (TMT)', quantity: 18.5, unit: 'Tons', rate: 850.00, cost: 15725 },
    { category: 'Structure', name: 'Concrete Aggregates', quantity: 4500, unit: 'Cu.Ft', rate: 1.80, cost: 8100 },
    { category: 'Finishes', name: 'Commercial Carpet Tiles', quantity: 5000, unit: 'Sq.Ft', rate: 3.80, cost: 19000 },
    { category: 'Fittings', name: 'Aluminium Frame Glass Doors', quantity: 12, unit: 'Pcs', rate: 650.00, cost: 7800 },
    { category: 'Electrical', name: 'Industrial Wiring & Panels', quantity: 1, unit: 'Lot', rate: 18000.00, cost: 18000 },
    { category: 'Plumbing', name: 'Commercial Piping & HVAC integration', quantity: 1, unit: 'Lot', rate: 24000.00, cost: 24000 }
  ],
  'proj-3': [
    { category: 'Structure', name: 'Cement (OPC)', quantity: 580, unit: 'Bags', rate: 8.50, cost: 4930 },
    { category: 'Structure', name: 'Bricks (Red Clay)', quantity: 16000, unit: 'Pcs', rate: 0.15, cost: 2400 },
    { category: 'Structure', name: 'Steel Rebar (TMT)', quantity: 3.2, unit: 'Tons', rate: 850.00, cost: 2720 },
    { category: 'Finishes', name: 'Interior Paint', quantity: 12, unit: 'Gallons', rate: 45.00, cost: 540 }
  ]
};

export const MOCK_COST_CATEGORIES: Record<string, CostCategory[]> = {
  'proj-1': [
    { name: 'Foundation', cost: 18500, percentage: 12.8, color: '#FF6B35' },
    { name: 'Structure / Masonry', cost: 52000, percentage: 35.8, color: '#1E90FF' },
    { name: 'Roofing', cost: 14200, percentage: 9.8, color: '#8B5CF6' },
    { name: 'Electrical Works', cost: 9500, percentage: 6.5, color: '#F59E0B' },
    { name: 'Plumbing & Sanitary', cost: 11000, percentage: 7.6, color: '#10B981' },
    { name: 'Interior & Finishes', cost: 22000, percentage: 15.2, color: '#EC4899' },
    { name: 'Labour Costs', cost: 12000, percentage: 8.3, color: '#3B82F6' },
    { name: 'Logistics & Transport', cost: 5800, percentage: 4.0, color: '#6B7280' }
  ],
  'proj-2': [
    { name: 'Foundation', cost: 68000, percentage: 14.1, color: '#FF6B35' },
    { name: 'Structure / Masonry', cost: 185000, percentage: 38.4, color: '#1E90FF' },
    { name: 'HVAC & Services', cost: 55000, percentage: 11.4, color: '#8B5CF6' },
    { name: 'Electrical Works', cost: 42000, percentage: 8.7, color: '#F59E0B' },
    { name: 'Plumbing', cost: 31000, percentage: 6.4, color: '#10B981' },
    { name: 'Interior & Finishes', cost: 62000, percentage: 12.9, color: '#EC4899' },
    { name: 'Labour Costs', cost: 29000, percentage: 6.0, color: '#3B82F6' },
    { name: 'Logistics & Transport', cost: 10000, percentage: 2.1, color: '#6B7280' }
  ]
};

export const MOCK_TIMELINE: Record<string, TimelineTask[]> = {
  'proj-1': [
    { id: 't1', name: 'Excavation & Site Prep', startMonth: 0, duration: 1, progress: 100, dependencies: [] },
    { id: 't2', name: 'Foundation Pouring', startMonth: 1, duration: 2, progress: 100, dependencies: ['t1'] },
    { id: 't3', name: 'RCC Columns & Framing', startMonth: 3, duration: 3, progress: 75, dependencies: ['t2'] },
    { id: 't4', name: 'Brickwork & Walls', startMonth: 5, duration: 2, progress: 20, dependencies: ['t3'] },
    { id: 't5', name: 'Roof Slab Casting', startMonth: 6, duration: 1.5, progress: 0, dependencies: ['t3'] },
    { id: 't6', name: 'Electrical Conduit Layout', startMonth: 7, duration: 1, progress: 0, dependencies: ['t4'] },
    { id: 't7', name: 'Plumbing Rough-ins', startMonth: 7.5, duration: 1, progress: 0, dependencies: ['t4'] },
    { id: 't8', name: 'Plastering & Priming', startMonth: 8, duration: 1.5, progress: 0, dependencies: ['t5'] },
    { id: 't9', name: 'Tiling & Cabinetry', startMonth: 9, duration: 2, progress: 0, dependencies: ['t8'] },
    { id: 't10', name: 'Painting & Finishing', startMonth: 10, duration: 1, progress: 0, dependencies: ['t9'] }
  ]
};

export const MOCK_SUSTAINABILITY: Record<string, SustainabilityMetrics> = {
  'proj-1': {
    greenScore: 84,
    solarReady: 'High (8.5 kW potential)',
    carbonFootprint: 14.2,
    rainwaterHarvesting: 'Yes (10,000L underground sump)',
    ecoMaterialsPercent: 42,
    energyRating: 'A++'
  },
  'proj-2': {
    greenScore: 78,
    solarReady: 'Medium (30 kW potential)',
    carbonFootprint: 45.8,
    rainwaterHarvesting: 'Yes (35,000L recycle loop)',
    ecoMaterialsPercent: 30,
    energyRating: 'A+'
  }
};

export const MOCK_ROOMS: Record<string, { name: string; count: number; area: string }[]> = {
  'proj-1': [
    { name: 'Living Room', count: 1, area: '450 sq ft' },
    { name: 'Bedrooms', count: 4, area: '820 sq ft total' },
    { name: 'Bathrooms', count: 3.5, area: '280 sq ft total' },
    { name: 'Kitchen', count: 1, area: '210 sq ft' },
    { name: 'Balcony', count: 2, area: '150 sq ft' },
    { name: 'Parking (Garage)', count: 1, area: '380 sq ft' }
  ]
};

export const MOCK_NOTIFICATIONS: Notification[] = [
  {
    id: 'n1',
    title: 'AI Analysis Complete',
    message: 'Blueprint report generated successfully for Eco-Vista Family Residence.',
    time: '5 mins ago',
    type: 'success'
  },
  {
    id: 'n2',
    title: 'High Cement Estimate Alert',
    message: 'Cement prices have increased by 4% in your local area. Budget adjusted.',
    time: '2 hours ago',
    type: 'warning'
  },
  {
    id: 'n3',
    title: 'New Design Version Uploaded',
    message: 'Architect Sarah uploaded "Eco-Vista Rev 3" CAD Export.',
    time: '1 day ago',
    type: 'info'
  }
];

export const MOCK_HISTORY: HistoryItem[] = [
  { id: 'h1', projectName: 'Eco-Vista Family Residence', action: 'Uploaded Design Rev 3 (PNG)', time: '2026-07-31 14:22', user: 'Architect Sarah' },
  { id: 'h2', projectName: 'Eco-Vista Family Residence', action: 'Generated Material Estimations', time: '2026-07-31 14:24', user: 'System AI' },
  { id: 'h3', projectName: 'Sunset Heights Duplex', action: 'Started Vision Analysis', time: '2026-07-31 16:10', user: 'Builder John' },
  { id: 'h4', projectName: 'Metropolitan Commercial Core', action: 'Exported BOQ Report (PDF)', time: '2026-07-30 11:15', user: 'Engineer Dave' }
];

export const MOCK_AI_RESPONSES = [
  {
    keywords: ['cement', 'concrete', 'material'],
    answer: "For residential duplex projects, we estimate roughly 0.4 to 0.45 bags of cement per square foot of built-up area for foundation and structure. For the Eco-Vista project, this totals about 850 bags. Replacing standard OPC with Portland Pozzolana Cement (PPC) can reduce your carbon footprint by 15%."
  },
  {
    keywords: ['cost', 'budget', 'price'],
    answer: "The estimated budget of $145,000 for your Eco-Vista Residence is broken down primarily into Structural Masonry (35.8%) and Interior Finishes (15.2%). You can reduce costs by 8% by optimizing the framing steel weight and using fly-ash bricks instead of standard red clay."
  },
  {
    keywords: ['timeline', 'gantt', 'schedule'],
    answer: "The 10-month schedule was predicted using historical build patterns. The foundation takes 2 months, followed by 3 months of framing. Finishing stages are sequential, with plastering, tiling, and painting spanning months 8 to 10. Heavy rainfall in your location may delay the roofing phase."
  },
  {
    keywords: ['solar', 'green', 'sustainable'],
    answer: "Your Green Score is 84/100. We recommend installing an 8.5 kW roof-mounted solar array facing South. This will cover 75% of residential energy consumption, yielding a net payback period of 4.8 years while preventing 10.6 metric tons of CO2 annually."
  }
];
