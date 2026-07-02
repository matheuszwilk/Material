export interface KPI {
  label: string;
  value: string | number;
  subValue?: string;
  trend?: number;
  trendLabel?: string;
  color: 'primary' | 'secondary' | 'warning' | 'error' | 'success';
  icon: string;
}

export interface Project {
  id: string;
  itemId: string;
  description: string;
  phase: string;
  fulfillment: 'PROCESSING' | 'COMPLETED' | 'PENDING' | 'CANCELLED';
  savings: string;
  progress: number;
}

export interface MetricPoint {
  name: string;
  value: number;
}

export interface StatusAudit{
  status: 'PROCESSING' | 'COMPLETED' | 'PENDING' | 'CANCELLED';
  
}