// Check ownership against the signed-in account and its persisted profile.
// Display names, roles and cached account/profile IDs do not grant edit access.
async function canEditProperty(property) {
  const token = localStorage.getItem('landvista_token');
  if (!token || !property?.profileId) return false;
  try {
    const account = await workflowRequest('identity', 'auth/session');
    if (!account?.id) return false;
    const profile = await workflowRequest('profile', 'profiles/account/' + encodeURIComponent(account.id));
    return localStorage.getItem('landvista_token') === token &&
      profile?.accountId === account.id && profile?.id === property.profileId;
  } catch (_) {
    return false;
  }
}
