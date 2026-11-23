import { Redirect, router } from 'expo-router';
import { useEffect } from 'react';
import { Tabs } from 'expo-router/js-tabs';
import { CalendarDays, Compass, House, LucideIcon, Target, UserRound } from 'lucide-react-native';
import { ActivityIndicator, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Logo } from '../../components/Logo';
import { ecouterOuvertures, enregistrerPush } from '../../lib/push';
import { estCurateur, useSession } from '../../lib/session';
import { useTheme } from '../../theme/ThemeProvider';

const icone = (I: LucideIcon) =>
  function IconeOnglet({ focused }: { focused: boolean }) {
    const t = useTheme();
    return <I size={23} color={focused ? t.c.texte : t.c.texteFaible} strokeWidth={focused ? 2.4 : 1.9} />;
  };

export default function Onglets() {
  const { pret, compte, eleve } = useSession();
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const eleveId = eleve?.id;

  // Notifications push : enregistrement du téléphone, puis ouverture de l'écran lié quand on touche une alerte.
  useEffect(() => {
    if (!eleveId) return;
    enregistrerPush().catch(() => undefined);
    return ecouterOuvertures((lien) => router.push(lien as never));
  }, [eleveId]);

  if (!pret) {
    return (
      <View style={{ flex: 1, backgroundColor: t.c.fond, alignItems: 'center', justifyContent: 'center', gap: 24 }}>
        <Logo taille={44} />
        <ActivityIndicator color={t.c.texteFaible} />
      </View>
    );
  }
  if (!compte) return <Redirect href="/bienvenue" />;
  // Un curateur sans profil d'élève va directement à son espace.
  if (!eleve) return <Redirect href={estCurateur(compte) ? '/curation' : '/creation'} />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: t.c.texte,
        tabBarInactiveTintColor: t.c.texteFaible,
        tabBarLabelStyle: { ...t.p.demi, fontSize: 11, lineHeight: 14 },
        tabBarItemStyle: { paddingVertical: 6 },
        tabBarStyle: { backgroundColor: t.c.fond, borderTopColor: t.c.bordure, borderTopWidth: t.f.largeurBordure, height: 66 + insets.bottom, paddingBottom: insets.bottom },
        sceneStyle: { backgroundColor: t.c.fond },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Accueil', tabBarIcon: icone(House) }} />
      <Tabs.Screen name="explorer" options={{ title: 'Explorer', tabBarIcon: icone(Compass) }} />
      <Tabs.Screen name="scout" options={{ title: 'Scout', tabBarIcon: icone(Target) }} />
      <Tabs.Screen name="radar" options={{ title: 'Radar', tabBarIcon: icone(CalendarDays) }} />
      <Tabs.Screen name="profil" options={{ title: 'Profil', tabBarIcon: icone(UserRound) }} />
    </Tabs>
  );
}
