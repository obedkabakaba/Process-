import * as Linking from 'expo-linking';
import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Check, CircleHelp, ExternalLink, FilePlus2, ShieldCheck, Sparkles, X } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { STATUTS } from '../../components/candidature';
import { symboleType } from '../../components/icones';
import { Bandeau, BandeauHorsLigne, Barre, Bouton, Carte, Choix, Ecran, ESPACE, Etat, Pastille, Section, Texte, Vignette } from '../../components/ui';
import { Candidature, envoyer, Evaluation, mesurer, obtenir, Opportunite, ResultatCandidature, StatutCandidature } from '../../lib/api';
import { formaterDate, formaterDelai } from '../../lib/format';
import { useSession } from '../../lib/session';
import { useChargement } from '../../lib/useChargement';
import { useTheme } from '../../theme/ThemeProvider';

export default function FicheOpportunite() {
  const t = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { eleve, definirEleve } = useSession();
  const [candidature, setCandidature] = useState<Candidature | null>(null);
  const [occupe, setOccupe] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [erreurCandidature, setErreurCandidature] = useState<string | null>(null);
  const { donnees, chargement, erreur, horsLigne, recharger } = useChargement<{ opportunite: Opportunite; evaluation: Evaluation | null }>(eleve ? `/scout/eleves/${eleve.id}/opportunites/${id}` : null);

  useEffect(() => {
    if (id) mesurer('opportunite_ouverte', { id });
  }, [id]);

  const eleveId = eleve?.id;
  const chargerCandidature = useCallback(async () => {
    if (!eleveId || !id) return;
    try {
      const liste = await obtenir<Candidature[]>(`/eleves/${eleveId}/candidatures`);
      setCandidature(liste.find((c) => c.opportuniteId === id) ?? null);
    } catch {
      // Hors-ligne ou accord parental manquant : le bloc candidature reste simplement fermé.
    }
  }, [eleveId, id]);
  useEffect(() => { chargerCandidature(); }, [chargerCandidature]);

  async function mettreAJour(changement: { statut?: StatutCandidature; documentsPrets?: string[] }) {
    if (!eleveId || !id) return;
    setOccupe(true);
    setErreurCandidature(null);
    try {
      const r = await envoyer<ResultatCandidature>(`/eleves/${eleveId}/candidatures/${id}`, changement, 'PUT');
      setCandidature(r.candidature);
      await definirEleve(r.eleve);
      setMessage(r.xpGagne > 0 ? `+${r.xpGagne} XP${r.nouveauxBadges.length ? ' · nouveau badge !' : ''}` : null);
    } catch (e) {
      setErreurCandidature(e instanceof Error ? e.message : 'Erreur inconnue');
    } finally {
      setOccupe(false);
    }
  }

  async function retirer() {
    if (!eleveId || !id) return;
    setOccupe(true);
    try {
      await envoyer(`/eleves/${eleveId}/candidatures/${id}`, {}, 'DELETE');
      setCandidature(null);
      setMessage(null);
    } catch (e) {
      setErreurCandidature(e instanceof Error ? e.message : 'Erreur inconnue');
    } finally {
      setOccupe(false);
    }
  }

  if (!donnees) {
    return (
      <Ecran bords={['bottom']}>
        <Etat chargement={chargement} erreur={erreur} onReessayer={recharger} />
      </Ecran>
    );
  }
  const { opportunite: o, evaluation } = donnees;
  const type = symboleType(o.type);
  const eligibilite = evaluation?.eligibilite;
  const aspect = {
    ok: { icone: Check, couleur: t.c.succes, fond: t.c.succesDoux },
    non: { icone: X, couleur: t.c.danger, fond: t.c.dangerDoux },
    a_verifier: { icone: CircleHelp, couleur: t.c.alerte, fond: t.c.alerteDoux },
  };
  const lien = o.urlOfficielle && !o.demo ? o.urlOfficielle : null;

  return (
    <Ecran bords={['bottom']} pied={lien ? <Bouton titre="Ouvrir le site officiel" icone={ExternalLink} onPress={() => { mesurer('site_officiel_ouvert', { id }); Linking.openURL(lien); }} /> : undefined}>
      <BandeauHorsLigne visible={horsLigne} />
      <Vignette icone={type.icone} emoji={type.emoji} taille={56} />
      <Texte v="note" c="doux" style={{ marginTop: ESPACE.m }}>{type.nom} · {o.organisme}</Texte>
      <Texte v="titre" accessibilityRole="header" style={{ marginTop: 2 }}>{o.titre}</Texte>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
        {o.demo ? <Pastille texte="Exemple de démonstration" /> : o.verifiee ? <Pastille icone={ShieldCheck} ton="succes" texte="Vérifiée par Kesho" /> : <Pastille ton="alerte" texte={`Confiance ${o.scoreConfiance} %`} />}
        {o.coutUsd === 0 && <Pastille texte="Gratuit" />}
      </View>

      <View style={{ flexDirection: 'row', gap: 10, marginTop: ESPACE.l }}>
        <Carte style={{ flex: 1 }}>
          <Texte v="note" c="doux">Date limite</Texte>
          <Texte v="fort" style={{ marginTop: 2 }}>{o.dateLimite ? formaterDate(o.dateLimite) : 'Sur le site officiel'}</Texte>
          {evaluation && evaluation.joursRestants !== null && <Texte v="note" c="accent" style={{ marginTop: 2 }}>{formaterDelai(evaluation.joursRestants)}</Texte>}
        </Carte>
        <Carte style={{ flex: 1 }}>
          <Texte v="note" c="doux">Lieu</Texte>
          <Texte v="fort" numberOfLines={2} style={{ marginTop: 2 }}>{o.enLigne ? 'En ligne' : o.lieu}</Texte>
        </Carte>
      </View>

      <Texte style={{ marginTop: ESPACE.m }}>{o.description}</Texte>

      {eligibilite && eligibilite.criteres.length > 0 && (
        <Section titre={eligibilite.eligible ? 'Tu peux postuler' : eligibilite.presqueEligible ? 'Tu y es presque' : 'Critères'}>
          <Carte>
            {eligibilite.criteres.map((c, i) => {
              const a = aspect[c.statut];
              return (
                <View key={c.code} style={{ flexDirection: 'row', gap: 12, marginTop: i === 0 ? 0 : 14 }}>
                  <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: a.fond, alignItems: 'center', justifyContent: 'center' }}>
                    <a.icone size={14} color={a.couleur} strokeWidth={3} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Texte v="fort">{c.libelle}</Texte>
                    {c.detail && <Texte v="petit" c="doux">{c.detail}</Texte>}
                  </View>
                </View>
              );
            })}
          </Carte>
        </Section>
      )}

      {o.avantages.length > 0 && (
        <Section titre="Ce que tu gagnes">
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {o.avantages.map((x) => (
              <Pastille key={x} texte={x} ton="accent" />
            ))}
          </View>
        </Section>
      )}

      <Section titre="Ma candidature">
        {!candidature ? (
          <Carte>
            <Texte c="doux">Suis tes documents et reçois un rappel avant la date limite.</Texte>
            <View style={{ marginTop: ESPACE.m }}>
              <Bouton titre="Je prépare ma candidature" icone={FilePlus2} variante="secondaire" onPress={() => mettreAJour({})} chargement={occupe} />
            </View>
          </Carte>
        ) : (
          <Carte>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: ESPACE.s }}>
              {STATUTS.map((st) => (
                <Choix key={st.valeur} libelle={st.nom} actif={candidature.statut === st.valeur} onPress={() => mettreAJour({ statut: st.valeur })} />
              ))}
            </View>
            {o.documents.length > 0 && (
              <View style={{ marginTop: ESPACE.l }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                  <Texte v="fort">Documents</Texte>
                  <Texte v="petit" c="doux">{candidature.documentsPrets.length}/{o.documents.length} prêts</Texte>
                </View>
                <Barre valeur={candidature.documentsPrets.length / o.documents.length} couleur={t.c.succes} hauteur={6} />
                {o.documents.map((d) => {
                  const pret = candidature.documentsPrets.includes(d);
                  return (
                    <Pressable
                      key={d}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: pret, disabled: occupe }}
                      disabled={occupe}
                      onPress={() => mettreAJour({ documentsPrets: pret ? candidature.documentsPrets.filter((x) => x !== d) : [...candidature.documentsPrets, d] })}
                      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44, marginTop: 6 }}
                    >
                      <View style={{ width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: pret ? t.c.succes : t.c.bordure, backgroundColor: pret ? t.c.succes : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                        {pret && <Check size={14} color={t.c.fond} strokeWidth={3} />}
                      </View>
                      <Texte style={{ flex: 1, textDecorationLine: pret ? 'line-through' : 'none' }} c={pret ? 'doux' : 'texte'}>{d}</Texte>
                    </Pressable>
                  );
                })}
              </View>
            )}
            <Pressable accessibilityRole="button" onPress={retirer} disabled={occupe} hitSlop={10} style={{ marginTop: ESPACE.l }}>
              <Texte v="petit" c="faible">Retirer de mes candidatures</Texte>
            </Pressable>
          </Carte>
        )}
        {message && <View style={{ marginTop: ESPACE.s }}><Bandeau icone={Sparkles} ton="succes" titre={message} /></View>}
        {erreurCandidature && <Texte v="petit" c="danger" style={{ marginTop: ESPACE.s }}>{erreurCandidature}</Texte>}
      </Section>

      <Texte v="note" c="faible" centre style={{ marginTop: ESPACE.l }}>Kesho ne demande jamais d'argent pour une opportunité.</Texte>
    </Ecran>
  );
}
