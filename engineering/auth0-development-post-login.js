// Auth0 Post Login Action. Install only after reviewing and setting the exact
// development Client ID as an Action secret named SKILLOR_DEVELOPMENT_CLIENT_ID.
// No hardcoded credentials or tenant-wide policy changes for other clients.
exports.onExecutePostLogin = async (event, api) => {
  if (!event.secrets.SKILLOR_DEVELOPMENT_CLIENT_ID ||
      event.client.client_id !== event.secrets.SKILLOR_DEVELOPMENT_CLIENT_ID) return;
  if (event.connection.name !== 'Skillor-Development-Users' ||
      !event.user.user_id.startsWith('auth0|')) {
    api.access.deny('This account is not authorized for the Skillor development application.');
    return;
  }
  api.idToken.setCustomClaim('https://skillor.in/claims/connection', event.connection.name);
};
