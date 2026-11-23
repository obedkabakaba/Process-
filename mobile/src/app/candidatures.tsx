import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { STATUTS } from '../components/candidature';
import { CarteCandidature } from '../components/CarteCandidature';
import { Ecran, ESPACE, Etat, Section } from '../components/ui';
import { Candidature, obtenir } from '../lib/api';
import { useSession } from '../lib/session';

/** Toutes les candidatures de l'élève, groupées par statut. */
export default function Candidatures() {
  const { eleve } = useSession();
  const [liste, setListe] = useState<Candidature[] | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  const charger = useCallback(async () => {
    if (!eleve) return;
    setErreur(null);
    try {
      setListe(await obtenir<Candidature[]>(`/eleves/${eleve.id}/candidatures`));
    } catch (e) {
      setErreur(e instanceof Error ? e.message : 'Erreur inconnue');
    }
  }, [eleve]);
  useFocusEffect(useCallback(() => { charger(); }, [charger]));

  const groupes = STATUTS.map((s) => ({ ...s, elements: (liste ?? []).filter((c) => c.statut === s.valeur) })).filter((g) => g.elements.length > 0);

  return (
    <Ecran bords={['bottom']}>
      <Etat chargement={!liste && !erreur} erreur={erreur} onReessayer={charger} vide={liste?.length === 0} messageVide="Aucune candidature. Ouvre une opportunité et appuie sur « Je prépare ma candidature »." />
      {groupes.map((g, i) => (
        <View key={g.valeur} style={{ marginTop: i === 0 ? 0 : ESPACE.s }}>
          <Section titre={`${g.nom} · ${g.elements.length}`}>
            {g.elements.map((c) => <CarteCandidature key={c.id} c={c} />)}
          </Section>
        </View>
      ))}
    </Ecran>
  );
}
