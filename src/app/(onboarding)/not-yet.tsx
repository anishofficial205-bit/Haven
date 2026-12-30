import { usePathname } from 'expo-router';
import { StepScreen } from '@/components/StepScreen';
import { HelplineList } from '@/components/HelplineList';
import { strings } from '@/i18n/en';
import { goBack } from '@/lib/nav';

/** Under 16: no account, a kind explanation, and helplines. */
export default function NotYetScreen() {
  const pathname = usePathname();
  return (
    <StepScreen onBack={() => goBack(pathname)} title={strings.notYet.title} subtitle={strings.notYet.body}>
      <HelplineList />
    </StepScreen>
  );
}
