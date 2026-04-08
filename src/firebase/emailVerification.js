import {
  sendEmailVerification as firebaseSendEmailVerification,
  reload,
} from 'firebase/auth';


export function isEmailPasswordProvider(user) {
  if (!user?.providerData?.length) return false;
  return user.providerData.some((p) => p.providerId === 'password');
}


export function needsEmailVerification(user) {
  if (!user?.email) return false;
  if (!isEmailPasswordProvider(user)) return false;
  return user.emailVerified !== true;
}


export async function sendVerificationEmail(user, actionCodeSettings) {
  await firebaseSendEmailVerification(user, actionCodeSettings);
}


export async function reloadAuthUser(user) {
  await reload(user);
}
