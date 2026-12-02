import { useState } from 'react';
import { PageHeader } from '@/components/navigation/PageHeader';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { FuelPricesForm } from '@/modules/fuel/components/FuelPricesForm';
import { FuelComparisonPanel } from '../components/FuelComparisonPanel';

type Tab = 'compare' | 'prices';

export function FuelsPage() {
  const [tab, setTab] = useState<Tab>('compare');
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Combustíveis" description="Compare custos e mantenha os preços atualizados." />
      <SegmentedControl<Tab>
        label="Seção"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'compare', label: 'Qual compensa mais?' },
          { value: 'prices', label: 'Preços por litro' },
        ]}
      />
      {tab === 'compare' ? <FuelComparisonPanel /> : <FuelPricesForm />}
    </div>
  );
}
