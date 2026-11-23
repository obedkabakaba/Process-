import { router, useFocusEffect } from 'expo-router';
import { ArrowRight, Bell, UsersRound, Zap } from 'lucide-react-native';
import { useCallback, useRef } from 'react';
import { Pressable } from 'react-native';
import { ScrollView, Text, View } from 'react-native';
import { CarteOpportunite } from '../../components/CarteOpportunite';
import { symboleType } from '../../components/icones';
import { TuileMetier } from '../../components/TuileMetier';
import { Bandeau, BandeauHorsLigne, Barre, Bouton, Ecran, ESPACE, Etat, Hero, Icone, Section, Texte } from '../../components/ui';
import { Candidature, Evenement, Fil, Notifications, Recommandations } from '../../lib/api';
import { CarteCandidature } from '../../components/CarteCandidature';
import { jourEtMois, niveauJeu } from '../../lib/format';
import { useSession } from '../../lib/session';
import { useChargement } from '../../lib/useChargement';
import { useTheme } from '../../theme/ThemeProvider';

export default function Accueil() {
  const t = useTheme();
  const { eleve, rafraichir } = useSession();
  const aPasseTest = !!eleve?.scoresRiasec;
  const enAttente = eleve?.consentement === 'en_attente';
  const fil = useChargement<Fil>(eleve && !enAttente ? `/scout/eleves/${eleve.id}/fil` : null);
  const radar = useChargement<Evenement[]>(eleve ? `/radar?niveau=${eleve.niveau}&province=${encodeURIComponent(eleve.province)}` : null);
  const reco = useChargement<Recommandations>(eleve && aPasseTest ? `/eleves/${eleve.id}/recommandations` : null);
  const notifs = useChargement<Notifications>(eleve ? `/eleves/${eleve.id}/notifications` : null);
  const candidatures = useChargement<Candidature[]>(eleve && !enAttente ? `/eleves/${eleve.id}/candidatures` : null);

  // Le profil (XP, badges) est relu à chaque retour sur l'accueil.
  // La référence évite de relancer l'effet quand le profil lui-même vient d'être mis à jour.
  const rafraichirRef = useRef(rafraichir);
  rafraichirRef.current = rafraichir;
  const rechargerNotifs = useRef(notifs.recharger);
  rechargerNotifs.current = notifs.recharger;
  const rechargerCandidatures = useRef(candidatures.recharger);
  rechargerCandidatures.current = candidatures.recharger;
  useFocusEffect(
    useCallback(() => {
      rafraichirRef.current();
      rechargerNotifs.current();
      rechargerCandidatures.current();
    }, []),
  );

  if (!eleve) return null;
  const jeu = niveauJeu(eleve.xp);
  const prochain = radar.donnees?.find((e) => !e.enCours) ?? radar.donnees?.[0];
  const opportunites = fil.donnees?.pourToi.slice(0, 2) ?? [];

  return (
    <Ecran>
      <BandeauHorsLigne visible={fil.horsLigne || radar.horsLigne} />

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: t.c.accentDoux, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={[t.p.gras, { fontSize: 18, color: t.c.surAccentDoux }]}>{eleve.prenom.charAt(0).toUpperCase()}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Texte v="note" c="doux">Mbote</Texte>
          <Texte v="sousTitre">{eleve.prenom}</Texte>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={`Notifications${notifs.donnees?.nonLues ? `, ${notifs.donnees.nonLues} non lues` : ''}`} onPress={() => router.push('/notifications')} hitSlop={8}
          style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: t.c.retrait, alignItems: 'center', justifyContent: 'center' }}>
          <Bell size={18} color={t.c.texte} />
          {!!notifs.donnees?.nonLues && (
            <View style={{ position: 'absolute', top: -2, right: -2, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, backgroundColor: t.c.accent, alignItems: 'center', justifyContent: 'center' }}>
              <Texte v="note" c="surAccent" style={{ fontSize: 10, lineHeight: 12 }}>{notifs.donnees.nonLues > 9 ? '9+' : notifs.donnees.nonLues}</Texte>
            </View>
          )}
        </Pressable>
        <View accessibilityLabel={`${eleve.xp} XP, niveau ${jeu.niveau}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: t.c.retrait, borderRadius: 999, paddingHorizontal: 12, height: 36 }}>
          <Icone icone={Zap} emoji="⚡" taille={16} couleur={t.c.texte} />
          <Texte v="fort">{eleve.xp}</Texte>
        </View>
      </View>

      <View style={{ marginTop: ESPACE.l }}>
        {!aPasseTest ? (
          <Hero>
            <Texte v="petit" c="heroDoux">3 minutes · +100 XP</Texte>
            <Texte v="titre" c="surHero" style={{ marginTop: 4 }}>Découvre les métiers faits pour toi</Texte>
            <View style={{ marginTop: ESPACE.l }}>
              <Bouton titre="Passer le test" variante="surHero" compact icone={ArrowRight} onPress={() => router.push('/test')} />
            </View>
          </Hero>
        ) : prochain ? (
          <Hero onPress={() => router.push('/(tabs)/radar')} etiquette={prochain.titre}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: ESPACE.m }}>
              <View style={{ flex: 1 }}>
                <Texte v="petit" c="heroDoux">{symboleType(prochain.type).nom} · {jourEtMois(prochain.dateDebut).jour} {jourEtMois(prochain.dateDebut).mois}</Texte>
                <Texte v="sousTitre" c="surHero" numberOfLines={2} style={{ marginTop: 4 }}>{prochain.titre}</Texte>
              </View>
              <View style={{ alignItems: 'center' }}>
                <Texte v="geant" c="heroAccent">{prochain.dansJours}</Texte>
                <Texte v="note" c="heroDoux">jours</Texte>
              </View>
            </View>
          </Hero>
        ) : null}
      </View>

      <View style={{ marginTop: ESPACE.m, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Texte v="note" c="doux">Niveau {jeu.niveau}</Texte>
        <View style={{ flex: 1 }}>
          <Barre valeur={jeu.progression} hauteur={6} />
        </View>
        <Texte v="note" c="faible">{jeu.restant} XP</Texte>
      </View>

      {enAttente ? (
        <View style={{ marginTop: ESPACE.l }}>
          <Bandeau icone={UsersRound} titre="Il manque l'accord de ton parent" texte="Entre son code pour voir tes opportunités." action="Entrer" onAction={() => router.push('/accord')} />
        </View>
      ) : (
        <Section titre="Pour toi" action="Tout voir" onAction={() => router.push('/(tabs)/scout')}>
          <Etat chargement={fil.chargement && !fil.donnees} erreur={fil.donnees ? null : fil.erreur} onReessayer={fil.recharger} vide={!!fil.donnees && opportunites.length === 0} messageVide="Kesho cherche des opportunités pour toi." />
          {opportunites.map((e) => (
            <CarteOpportunite key={e.opportuniteId} element={e} onPress={() => router.push(`/opportunite/${e.opportunite.id}`)} />
          ))}
        </Section>
      )}

      {!!candidatures.donnees?.some((c) => c.statut === 'a_preparer' || c.statut === 'postulee') && (
        <Section titre="Mes candidatures" action="Tout voir" onAction={() => router.push('/candidatures')}>
          {candidatures.donnees
            .filter((c) => c.statut === 'a_preparer' || c.statut === 'postulee')
            .sort((a, b) => (a.joursRestants ?? 999) - (b.joursRestants ?? 999))
            .slice(0, 2)
            .map((c) => <CarteCandidature key={c.id} c={c} />)}
        </Section>
      )}

      {reco.donnees && (
        <Section titre="Tes métiers" action="Mon ADN" onAction={() => router.push('/resultat')}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -ESPACE.m }} contentContainerStyle={{ paddingHorizontal: ESPACE.m, gap: 10 }}>
            {reco.donnees.metiers.slice(0, 8).map((m) => (
              <TuileMetier key={m.slug} metier={m} largeur={156} onPress={() => router.push(`/metier/${m.slug}`)} />
            ))}
          </ScrollView>
        </Section>
      )}
    </Ecran>
  );
}
