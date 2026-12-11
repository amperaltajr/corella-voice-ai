import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [
    cloudflareTest({
      wrangler: { configPath: "./wrangler.jsonc" },
      remoteBindings: false,
      miniflare: {
        // Test-only values. They override wrangler.jsonc vars and .dev.vars.
        bindings: {
          TWILIO_AUTH_TOKEN: "test-auth-token",
          ADMIN_SECRET_MANUAL: "test-manual-secret",
          ADMIN_SECRET_WATCHDOG: "test-watchdog-secret",
          ADMIN_SECRET_OPS: "test-ops-secret",
          HANDOFF_SECRET: "test-handoff-secret",
          PRIMARY_SIP_URI: "sip:primary@ai1.test",
          BACKUP_SIP_URI: "sip:backup@ai2.test",
          CONTACT_CENTRE_NUMBER: "+61200000000",
          VOICEMAIL_CALLBACK_URL: "https://hooks.test/events/voicemail",
          AI_DIAL_TIMEOUT_SECONDS: "8",
        },
      },
    }),
  ],
});
