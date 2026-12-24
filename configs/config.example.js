// Copy this file to config.js and fill it in to use a real ThingSpeak channel.
// config.js is in .gitignore. Without it, the dashboard runs in demo mode.
//
// Anyone who can open the page can read this key, so only use a Read API Key.
// Leave READ_API_KEY empty if the channel is public.
window.CONFIG = {
  DEMO_MODE: false,
  CHANNEL_ID: 'YOUR_CHANNEL_ID',
  READ_API_KEY: ''
};
