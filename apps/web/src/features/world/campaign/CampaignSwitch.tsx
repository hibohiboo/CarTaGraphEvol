import { COMMON, type WorldCampaign } from '@cartagraph/core/world/campaign.ts';
import { Chips } from '../Chips.tsx';

const ALL = '';

export function CampaignSwitch({
  campaigns,
  chosen,
  onChange,
}: {
  campaigns: WorldCampaign[];
  chosen: WorldCampaign | undefined;
  onChange: (campaign: WorldCampaign | undefined) => void;
}) {
  return (
    <Chips
      label="キャンペーン"
      items={[{ id: ALL, name: 'すべて' }, ...campaigns, COMMON]}
      chosen={[chosen?.id ?? ALL]}
      onChange={(id) => {
        onChange([...campaigns, COMMON].find((c) => c.id === id));
      }}
    />
  );
}
