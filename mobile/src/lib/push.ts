import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { envoyer } from './api';

/** Affiche les notifications reçues pendant que l'appli est ouverte. */
export function configurerAffichagePush(): void {
  if (Platform.OS === 'web') return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
  });
}

/**
 * Demande l'autorisation et enregistre le jeton push du téléphone auprès de l'API.
 * Ne fait rien sur le web, sur un émulateur, ou tant que le projet EAS n'est pas configuré (projectId).
 */
export async function enregistrerPush(): Promise<'ok' | 'refuse' | 'indisponible'> {
  if (Platform.OS === 'web' || !Device.isDevice) return 'indisponible';
  const projectId = (Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined)?.eas?.projectId;
  if (!projectId) return 'indisponible';
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', { name: 'Kesho', importance: Notifications.AndroidImportance.DEFAULT });
  }
  let { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') status = (await Notifications.requestPermissionsAsync()).status;
  if (status !== 'granted') return 'refuse';
  const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
  await envoyer('/moi/push', { jeton: data }, 'PUT');
  return 'ok';
}

/** Ouvre l'écran lié quand l'élève touche une notification. Renvoie la fonction qui arrête l'écoute. */
export function ecouterOuvertures(ouvrir: (lien: string) => void): () => void {
  if (Platform.OS === 'web') return () => undefined;
  const abonnement = Notifications.addNotificationResponseReceivedListener((r) => {
    const lien = r.notification.request.content.data?.lien;
    if (typeof lien === 'string' && lien.startsWith('/')) ouvrir(lien);
  });
  return () => abonnement.remove();
}

/** À la déconnexion : ce téléphone ne doit plus recevoir les notifications de ce compte. */
export async function oublierPush(): Promise<void> {
  if (Platform.OS === 'web') return;
  await envoyer('/moi/push', { jeton: null }, 'PUT').catch(() => undefined);
}
