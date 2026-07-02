import { KPI, Project, MetricPoint } from './types';





export const IMAGES = {
  TECHNICAL_BLUEPRINT: "https://lh3.googleusercontent.com/aida-public/AB6AXuA4VkAstNyU5ZUUISoPytVIu8bIMje0CmojpYMfNwCvA24ee4oOSB-5_zhiy1JvimmRStT4XPfGdN9orcilC2j51M2HCZpsKInN6NP53osuQvAYUufkMcAIqUOQjDBLvkNnbRmXbarUhx942AzvLtS8IcQUUbw_EWU7wr3j4vrMKvdmOwqKu8TRTFwLtr69xgMZ2TGhU1TVlPEz_VU54Wv7s5Zi6NTvZvsSSRgMidCPxRjRNxyQ6tGQqSAVRFVOleqJTefsXywC4g",
  EXECUTIVE_USER: "https://lh3.googleusercontent.com/aida-public/AB6AXuC1O6cJb8TGTXuAME9bxwTgzLdYG4lVzp0QYj9XANgzI4yhghg9RtmGa4drIIGGkhEMFiNCO0xTcXXmk7URuaVwGMJVFYdy0ZAbmDMn2V3OgQtJLb07wzijv9UDbaFE5CtuXGfIA4tFKu5hGhhHXbW5GhK_rfDkqdAPTVkmJP24CKbeC0rgj97_xzGBNY6eJwuc8eBAK7ZHLz4dJm4xiski_FNmgW3HbyQrV7M_AFklrdIV72j4HZqzpbsIVoY4MMzpJmK7rNGbrw",
  LEAD_ENGINEER: "https://lh3.googleusercontent.com/aida-public/AB6AXuBNeIiZxgPZNpgU2YSBqdKDFx1BIMDO5zZb2IT5prYfmIsyaJfYBZXwL-EEeWJQppKWjyYM_cNOC78K_ZRdQNpi_tYPZOoqMEeREE6jWa_kZaJKjufgtHIx3b3nUIbKin-sSfFNNhVVRcuiXA7By0jbnjqTSqOo9JE2DXBMwCL6_abskEKyE4bDg1MG8u6vPsDlxBaUXhTOJYn94Xv-r7QGos0ESE8BwqbzmnpwH6YSxaoljf5Uh1rQf1-WeM_Nzzak1qPm6TIWkg"
};

export const KPIS: KPI[] = [
  {
    label: "Logistics Cost Reduction",
    value: "$2,482,900",
    subValue: "Total Savings",
    trend: -14.2,
    trendLabel: "from last quarter",
    color: "primary",
    icon: "trending_down"
  },
  {
    label: "Audit Lifecycle",
    value: "1,240 / 1,400",
    subValue: "88% Completed",
    color: "secondary",
    icon: "fact_check"
  },
  {
    label: "Packing Efficiency",
    value: "84.2%",
    subValue: "Avg. Utilization",
    trend: 22.5,
    trendLabel: "improvement",
    color: "success",
    icon: "trending_up"
  }
];

export const PROJECTS: Project[] = [
  {
    id: "1",
    itemId: "MPS-293-AX",
    description: "Aluminum Casting Protectors",
    phase: "Quality",
    fulfillment: "PROCESSING",
    savings: "$12,400.00",
    progress: 50
  },
  {
    id: "2",
    itemId: "MPS-881-BZ",
    description: "High-Tensile Steel Fasteners",
    phase: "Supplier",
    fulfillment: "COMPLETED",
    savings: "$48,250.00",
    progress: 100
  },
  {
    id: "3",
    itemId: "MPS-004-LQ",
    description: "Electronic Control Module V3",
    phase: "Materials",
    fulfillment: "PENDING",
    savings: "$2,100.00",
    progress: 10
  },
  {
    id: "4",
    itemId: "MPS-119-KC",
    description: "Hydraulic Hose Assemblies",
    phase: "R&D",
    fulfillment: "CANCELLED",
    savings: "$0.00",
    progress: 25
  }
];

export const SAVINGS_HISTORY: MetricPoint[] = [
  { name: 'Jan', value: 4000 },
  { name: 'Feb', value: 3000 },
  { name: 'Mar', value: 2000 },
  { name: 'Apr', value: 2780 },
  { name: 'May', value: 1890 },
  { name: 'Jun', value: 2390 },
];
