import { Appearance, ScrollView, useColorScheme, View } from "react-native";
import { ThemedView } from "../../components/ThemedView";
import { ThemedText } from "../../components/ThemedText";
import { ThemedPressable } from "../../components/ThemedPressable";
import { useTheme } from "../../hooks/useTheme";
import { toast } from "../../lib/toast";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const { spacing } = useTheme();
  return (
    <View style={{ gap: spacing["3"] }}>
      <ThemedText variant="label">{title}</ThemedText>
      {children}
    </View>
  );
}

export default function TestScreen() {
  const { colors, spacing, radius } = useTheme();
  const scheme = useColorScheme() ?? 'dark';

  return (
    <ThemedView style={{ flex: 1 }}>
      <ScrollView
        contentContainerStyle={{ padding: spacing["4"], gap: spacing["8"] }}
        showsVerticalScrollIndicator={false}
      >
        {/* Tipografia */}
        <Section title="TIPOGRAFIA">
          <ThemedText variant="title">Titolo principale</ThemedText>
          <ThemedText variant="subtitle">Sottotitolo di sezione</ThemedText>
          <ThemedText variant="default">
            Default — testo corpo per descrizioni e contenuti dell'interfaccia.
          </ThemedText>
          <ThemedText variant="muted">
            Muted — informazioni secondarie con minore enfasi visiva.
          </ThemedText>
          <ThemedText variant="label">LABEL CAMPO</ThemedText>
          <ThemedText variant="caption">Caption — nota piccola o metadato</ThemedText>
        </Section>

        {/* Superfici */}
        <Section title="SUPERFICI (ThemedView)">
          {(["default", "surface", "elevated"] as const).map((v) => (
            <ThemedView
              key={v}
              variant={v}
              style={{
                padding: spacing["4"],
                borderRadius: radius.lg,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              <ThemedText variant="label">variant="{v}"</ThemedText>
            </ThemedView>
          ))}
        </Section>

        {/* Pulsanti */}
        <Section title="PULSANTI (ThemedPressable)">
          <ThemedPressable label="Primary" variant="primary" />
          <ThemedPressable label="Secondary" variant="secondary" />
          <ThemedPressable label="Ghost" variant="ghost" />
          <ThemedPressable label="Danger" variant="danger" />
        </Section>

        {/* Stati */}
        <Section title="STATI">
          <ThemedPressable label="Primary · loading" variant="primary" loading />
          <ThemedPressable label="Primary · disabled" variant="primary" disabled />
          <ThemedPressable label="Secondary · loading" variant="secondary" loading />
          <ThemedPressable label="Secondary · disabled" variant="secondary" disabled />
        </Section>

        {/* Toast */}
        <Section title="TOAST">
          <ThemedPressable
            label="Successo"
            variant="primary"
            onPress={() => toast.success('Operazione completata con successo')}
          />
          <ThemedPressable
            label="Errore"
            variant="danger"
            onPress={() => toast.error('Si è verificato un errore imprevisto')}
          />
          <ThemedPressable
            label="Info"
            variant="secondary"
            onPress={() => toast.info('Informazione di sistema')}
          />
        </Section>

        {/* Tema */}
        <Section title="TEMA">
          <ThemedPressable
            label={scheme === 'dark' ? 'Passa a Light Mode' : 'Passa a Dark Mode'}
            variant="secondary"
            onPress={() => Appearance.setColorScheme(scheme === 'dark' ? 'light' : 'dark')}
          />
        </Section>

        {/* Accento */}
        <Section title="ACCENTO">
          <ThemedView
            style={{
              padding: spacing["4"],
              borderRadius: radius.lg,
              borderLeftWidth: 3,
              borderLeftColor: colors.accent,
              backgroundColor: colors.surface,
            }}
          >
            <ThemedText style={{ color: colors.accent }} variant="label">
              ACCENTO DORATO MTG
            </ThemedText>
            <ThemedText variant="default">
              Usato per highlight importanti, premi o azioni speciali.
            </ThemedText>
          </ThemedView>
        </Section>
      </ScrollView>
    </ThemedView>
  );
}
