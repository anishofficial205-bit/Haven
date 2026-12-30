import { usePathname } from 'expo-router';

import { AppText } from '@/components/AppText';
import { HelplineList } from '@/components/HelplineList';
import { StepScreen } from '@/components/StepScreen';
import { strings } from '@/i18n/en';
import { goBack } from '@/lib/nav';

/** Under 16: no account, a kind explanation, and helplines. */
export default function NotYetScreen() {
  const pathname = usePathname();
  return (
    <StepScreen tone="mint" art="mint" onBack={() => goBack(pathname)} title={strings.notYet.title}>
      <AppText>{strings.notYet.body}</AppText>
      <HelplineList />
    </StepScreen>
  );
}
