import { usePathname } from 'expo-router';

import { PersonalSteps } from '@/components/PersonalSteps';
import { useAnswers } from '@/lib/answers';
import { useAuth } from '@/lib/auth';
import { goBack } from '@/lib/nav';

/** The sign-up questions again, to change any answer later. */
export default function AnswersScreen() {
  const pathname = usePathname();
  const { profile } = useAuth();
  const answers = useAnswers();
  if (!answers.data) return null;
  return (
    <PersonalSteps
      username={profile?.username ?? ''}
      initial={answers.data}
      onBack={() => goBack(pathname)}
      onDone={() => goBack(pathname)}
    />
  );
}
