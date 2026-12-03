import { House, ListClock, type LucideIcon } from 'lucide-react';

export interface NavItem {
  to: string;
  label: string;
  shortLabel: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Início', shortLabel: 'Início', icon: House },
  { to: '/viagens', label: 'Minhas Viagens', shortLabel: 'Viagens', icon: ListClock },
];
