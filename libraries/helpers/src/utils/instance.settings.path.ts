// The public GET /instance/settings, under which the client keeps it in SWR
// (INSTANCE_SETTINGS_KEY) and the auth layout seeds it from the server
// (instanceSettingsServerSide). Its own file, so both sides can import it.
export const INSTANCE_SETTINGS_PATH = '/instance/settings';
