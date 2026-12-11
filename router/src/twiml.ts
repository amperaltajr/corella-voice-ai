const XML_ENTITIES: Record<string, string> = {
  "<": "&lt;",
  ">": "&gt;",
  "&": "&amp;",
  "'": "&apos;",
  '"': "&quot;",
};

export function escapeXml(value: string): string {
  return value.replace(/[<>&'"]/g, (char) => XML_ENTITIES[char] ?? char);
}

export function twiml(body: string): Response {
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><Response>${body}</Response>`, {
    headers: { "Content-Type": "text/xml; charset=utf-8" },
  });
}

/** Connect the caller to a voice AI over SIP. The CallSid travels as a custom header. */
export function dialAi(
  sipUri: string,
  callSid: string,
  action: string,
  timeoutSeconds: number,
  sayFirst?: string,
): string {
  const separator = sipUri.includes("?") ? "&" : "?";
  const uri = `${sipUri}${separator}X-Corella-Call-Id=${encodeURIComponent(callSid)}`;
  const say = sayFirst ? `<Say>${escapeXml(sayFirst)}</Say>` : "";
  return (
    `${say}<Dial action="${escapeXml(action)}" timeout="${timeoutSeconds}" answerOnBridge="true">` +
    `<Sip>${escapeXml(uri)}</Sip></Dial>`
  );
}

/**
 * Backup 2: the client's contact centre line. The action URL matters: without it, Twilio would play
 * the voicemail prompt to a caller whose conversation with a person had just ended normally.
 */
export function dialHuman(number: string): string {
  return (
    `<Say>Connecting you to our team.</Say>` +
    `<Dial action="/voice/after-human" timeout="60"><Number>${escapeXml(number)}</Number></Dial>`
  );
}

/** The action URL is required: without it, Twilio posts the recording back to the current URL. */
export function voicemail(recordingCallbackUrl: string): string {
  return (
    `<Say>Sorry, everyone is busy. Please leave your name, number and reason for calling after the tone.</Say>` +
    `<Record action="/voice/after-voicemail" maxLength="120" playBeep="true" ` +
    `recordingStatusCallback="${escapeXml(recordingCallbackUrl)}" />`
  );
}

export const GOODBYE = "<Say>Thank you. Goodbye.</Say><Hangup/>";
export const HANGUP = "<Hangup/>";
