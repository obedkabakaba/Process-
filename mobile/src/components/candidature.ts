import { CircleCheck, CircleX, Clock, LucideIcon, Send, Trophy } from 'lucide-react-native';
import { StatutCandidature } from '../lib/api';

export const STATUTS: { valeur: StatutCandidature; nom: string; icone: LucideIcon; ton: 'neutre' | 'accent' | 'succes' | 'danger' }[] = [
  { valeur: 'a_preparer', nom: 'À préparer', icone: Clock, ton: 'neutre' },
  { valeur: 'postulee', nom: 'Envoyée', icone: Send, ton: 'accent' },
  { valeur: 'acceptee', nom: 'Acceptée', icone: Trophy, ton: 'succes' },
  { valeur: 'refusee', nom: 'Refusée', icone: CircleX, ton: 'danger' },
];

export const statut = (valeur: StatutCandidature) => STATUTS.find((s) => s.valeur === valeur) ?? { valeur, nom: 'Abandonnée', icone: CircleCheck, ton: 'neutre' as const };

export const BADGES: Record<string, { nom: string; emoji: string }> = {
  explorateur: { nom: 'Explorateur', emoji: '🧭' },
  candidat: { nom: 'Candidat', emoji: '📨' },
  laureat: { nom: 'Lauréat', emoji: '🏆' },
};
