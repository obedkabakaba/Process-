import { router, useFocusEffect } from 'expo-router';
import { Bell, CalendarDays, Clock, LucideIcon, Target } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Ecran, ESPACE, Etat, Texte, Vignette } from '../components/ui';
import { envoyer, NotificationKesho, Notifications, obtenir } from '../lib/api';
import { tempsEcoule } from '../lib/format';
import { useSession } from '../lib/session';
import { useTheme } from '../theme/ThemeProvider';

const ICONES: Record<string, { icone: LucideIcon; emoji: string; ton: 'accent' | 'alerte' | 'neutre' }> = {
  nouvelle_opportunite: { icone: Target, emoji: '🎯', ton: 'accent' },
  rappel_date_limite: { icone: Clock, emoji: '⏰', ton: 'alerte' },
  radar: { icone: CalendarDays, emoji: '📅', ton: 'neutre' },
};

/** Centre de notifications : tout est marqué comme lu à l'ouverture. */
export default function NotificationsEcran() {
  const t = useTheme();
  const { eleve } = useSession();
  const [donnees, setDonnees] = useState<Notifications | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  const charger = useCallback(async () => {
    if (!eleve) return;
    setErreur(null);
    try {
      const r = await obtenir<Notifications>(`/eleves/${eleve.id}/notifications`);
      setDonnees(r);
      if (r.nonLues > 0) await envoyer(`/eleves/${eleve.id}/notifications/lues`, {});
    } catch (e) {
      setErreur(e instanceof Error ? e.message : 'Erreur inconnue');
    }
  }, [eleve]);
  useFocusEffect(useCallback(() => { charger(); }, [charger]));

  const ouvrir = (n: NotificationKesho) => { if (n.lien) router.push(n.lien as never); };

  return (
    <Ecran bords={['bottom']}>
      <Etat chargement={!donnees && !erreur} erreur={erreur} onReessayer={charger} vide={donnees?.notifications.length === 0} messageVide="Pas encore de notification. Kesho te prévient des nouvelles opportunités et des dates limites." />
      {donnees?.notifications.map((n) => {
        const a = ICONES[n.type] ?? { icone: Bell, emoji: '🔔', ton: 'neutre' as const };
        const nonLue = !n.lueLe;
        return (
          <Pressable
            key={n.id}
            accessibilityRole="button"
            accessibilityLabel={`${n.titre}. ${n.texte}${nonLue ? '. Non lue' : ''}`}
            onPress={() => ouvrir(n)}
            style={({ pressed }) => ({ flexDirection: 'row', gap: 12, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: t.c.bordure, opacity: pressed ? 0.7 : 1 })}
          >
            <Vignette icone={a.icone} emoji={a.emoji} ton={a.ton} taille={40} />
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Texte v="fort" style={{ flex: 1 }}>{n.titre}</Texte>
                {nonLue && <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: t.c.accent }} />}
              </View>
              <Texte c="doux" numberOfLines={2}>{n.texte}</Texte>
              <Texte v="note" c="faible" style={{ marginTop: 4 }}>{tempsEcoule(n.createdAt)}</Texte>
            </View>
          </Pressable>
        );
      })}
      <View style={{ height: ESPACE.l }} />
    </Ecran>
  );
}
