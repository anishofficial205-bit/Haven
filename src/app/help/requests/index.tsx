import { router } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { Chip } from '@/components/Chip';
import { ActionRow, Monogram } from '@/components/HelpParts';
import { ScreenHeader } from '@/components/ScreenHeader';
import { useTheme } from '@/hooks/useTheme';
import { strings } from '@/i18n/en';
import { useAuth } from '@/lib/auth';
import { PROFESSIONAL_TYPES, useMyRequests } from '@/lib/help';
import { useHelpTools } from '@/lib/helpTools';
import { TYPE_ICONS } from '@/lib/icons';
import { useBlockScreenshots } from '@/lib/privacy';
import { timeAgo } from '@/lib/time';
import { spacing } from '@/theme';

const copy = strings.help;

export default function MyRequestsScreen() {
  useBlockScreenshots();
  const theme = useTheme();
  const { profile } = useAuth();
  const requests = useMyRequests(profile?.id);
  const { tools } = useHelpTools();
  // What someone kept stays reachable after a chat is deleted.
  const kept = {
    therapist: tools.small,
    intimacy_coach: tools.line && `“${tools.line}”`,
    legal_advisor: tools.notes.length > 0 ? copy.notes(tools.notes.length) : null,
  };
  const keptTypes = PROFESSIONAL_TYPES.filter((type) => kept[type]);

  return (
    <View style={[styles.page, { backgroundColor: theme.background }]}>
      <ScreenHeader title={copy.myRequests} />
      <ScrollView contentContainerStyle={styles.content}>
        {requests.isPending ? <ActivityIndicator color={theme.primary} /> : null}
        {requests.isError ? <AppText color={theme.danger}>{strings.common.genericError}</AppText> : null}
        {requests.data?.length === 0 ? (
          <AppText color={theme.textSecondary} style={styles.empty}>
            {copy.noRequests}
          </AppText>
        ) : null}
        {requests.data?.map((request) => (
          <Pressable
            key={request.id}
            accessibilityRole="button"
            onPress={() => router.push({ pathname: '/help/requests/[id]', params: { id: request.id } })}>
            <Card>
              <View style={styles.row}>
                <Monogram name={request.professionals?.name ?? ''} />
                <View style={styles.flex}>
                  <AppText variant="bodyStrong">{request.professionals?.name}</AppText>
                  <AppText variant="label" color={theme.textSecondary}>
                    {copy.types[request.type].name} · {timeAgo(request.created_at)}
                  </AppText>
                </View>
                <Chip label={request.paused ? copy.pausedStatus : copy.statuses[request.status]} />
                <ChevronRight size={20} color={theme.textSecondary} />
              </View>
              <AppText color={theme.textSecondary} numberOfLines={2}>
                {request.message}
              </AppText>
            </Card>
          </Pressable>
        ))}
        {keptTypes.length > 0 ? (
          <View style={styles.kept}>
            <AppText variant="heading">{copy.tools.yours}</AppText>
            {keptTypes.map((type) => (
              <ActionRow
                key={type}
                icon={TYPE_ICONS[type]}
                title={copy.tools[type]}
                body={kept[type]!}
                onPress={() => router.push({ pathname: '/help/tool/[type]', params: { type } })}
              />
            ))}
            <AppText variant="label" color={theme.textSecondary}>
              {copy.tools.onPhone}
            </AppText>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  empty: {
    textAlign: 'center',
    paddingVertical: spacing.xxl,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  flex: {
    flex: 1,
  },
  kept: {
    gap: spacing.md,
    marginTop: spacing.lg,
  },
});
