import { router } from 'expo-router';
import { View } from 'react-native';
import { Candidature } from '../lib/api';
import { formaterDelai } from '../lib/format';
import { useTheme } from '../theme/ThemeProvider';
import { statut } from './candidature';
import { symboleType } from './icones';
import { Barre, Carte, Pastille, Texte, Vignette } from './ui';

/** Résumé d'une candidature : statut, délai et documents prêts. */
export function CarteCandidature({ c }: { c: Candidature }) {
  const t = useTheme();
  const type = symboleType(c.opportunite.type);
  const st = statut(c.statut);
  const total = c.opportunite.documents.length;
  const urgent = c.statut === 'a_preparer' && c.joursRestants !== null && c.joursRestants <= 7;
  return (
    <Carte onPress={() => router.push(`/opportunite/${c.opportuniteId}`)} etiquette={c.opportunite.titre} style={{ marginBottom: 10 }}>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Vignette icone={type.icone} emoji={type.emoji} taille={40} />
        <View style={{ flex: 1 }}>
          <Texte v="note" c="doux" numberOfLines={1}>{type.nom} · {c.opportunite.organisme}</Texte>
          <Texte v="fort" numberOfLines={2}>{c.opportunite.titre}</Texte>
        </View>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
        <Pastille icone={st.icone} ton={st.ton} texte={st.nom} />
        {c.statut === 'a_preparer' && <Pastille ton={urgent ? 'danger' : 'neutre'} texte={formaterDelai(c.joursRestants)} />}
      </View>
      {c.statut === 'a_preparer' && total > 0 && (
        <View style={{ marginTop: 12, gap: 6 }}>
          <Barre valeur={c.documentsPrets.length / total} couleur={t.c.succes} hauteur={6} />
          <Texte v="note" c="doux">{c.documentsPrets.length}/{total} documents prêts</Texte>
        </View>
      )}
    </Carte>
  );
}

