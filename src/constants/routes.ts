import { 
  ShieldCheck, LayoutDashboard, FileCheck, BarChart3, Settings, 
  User, Eye, Layers, ChevronLeft, ChevronRight, Coins 
} from 'lucide-react';


// Lista pura contendo caminhos e permissões corporativas
export const SIDEBAR_ROUTES = [
 { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['admin'] },
 { to: '/patrol', label: 'Patrol', icon: FileCheck, roles: ['admin', 'manager'] },
 { to: '/viability', label: 'Viability', icon: ShieldCheck, roles: ['admin', 'manager', 'supervisor'] },
 { to: '/listagem_geral', label: 'List View', icon: Layers, roles: ['admin', 'manager','supervisor', 'user'] },
 { to: '/resume', label: 'Resume', icon: Eye, roles: ['admin', 'manager','supervisor', 'user'] },
 { to: '/analytics', label: 'Analytics', icon: BarChart3, roles: ['admin', 'manager'] }, // Restrito a Admin e Manager
 { to: '/settings', label: 'Settings', icon: Settings, roles: ['admin'] },
 { to: '/admin', label: 'Admin Panel', icon: User, roles: ['admin'] }, // Exclusivo Admin
 { to: '/admin/upload', label: 'Data Import (ETL)', icon: Coins, roles: ['admin'] }, // Exclusivo Admin
];



// Lista pura contendo caminhos e permissões corporativas
export const SIDEBAR_ROUTES_original = [
  { to: '/dashboard', label: 'Dashboard', roles: ['admin', 'manager', ] },
  { to: '/patrol', label: 'Patrol', roles: ['admin', 'manager', ] },
  { to: '/viability', label: 'Viability', roles: ['admin', 'manager','supervisor'] },
  { to: '/listagem_geral', label: 'List View', roles: ['admin', 'manager','supervisor', 'user'] },
  { to: '/resume', label: 'Resume', roles: ['admin', 'manager','supervisor', 'user'] },
  { to: '/analytics', label: 'Analytics', roles: ['admin', 'manager'] }, 
  { to: '/settings', label: 'Settings', roles: ['admin', 'manager', ] },
  { to: '/admin', label: 'Admin Panel', roles: ['admin'] }, 
  { to: '/admin/upload', label: 'Data Import (ETL)', roles: ['admin'] }, 
];

