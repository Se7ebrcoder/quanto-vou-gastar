import { Car, Fuel, House, ListClock, Scale, type LucideIcon } from 'lucide-react';

export interface NavItem {
  to: string;
  label: string;
  shortLabel: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Início', shortLabel: 'Início', icon: House },
  { to: '/veiculos', label: 'Meus Veículos', shortLabel: 'Veículos', icon: Car },
  { to: '/viagens', label: 'Minhas Viagens', shortLabel: 'Viagens', icon: ListClock },
  { to: '/combustiveis', label: 'Combustíveis', shortLabel: 'Combustíveis', icon: Scale },
  { to: '/postos', label: 'Postos', shortLabel: 'Postos', icon: Fuel },
];
