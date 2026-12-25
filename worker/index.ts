// Runs before the static assets. paperust.com answers over HTTPS only, and www.paperust.com
// redirects to it. The zone-wide "Always Use HTTPS" setting must stay off, because the X3 and X4
// download updates from dl.paperust.com over plain HTTP.

const HOST = "paperust.com";
const WWW = `www.${HOST}`;

// The files of the latest release for the web installer. A page may not read them from GitHub or
// from dl.paperust.com, which send no CORS headers, so they pass through here.
const MIRROR = "https://dl.paperust.com/firmware/";
const FIRMWARE = /^\/firmware\/(paperust-release\.txt|paperust-x4pro\.bin|paperust-xteink-c3\.bin)$/;

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.hostname === WWW || (url.hostname === HOST && url.protocol === "http:")) {
      url.protocol = "https:";
      url.hostname = HOST;
      url.port = "";
      return Response.redirect(url.href, 301);
    }
    const file = request.method === "GET" ? FIRMWARE.exec(url.pathname)?.[1] : undefined;
    const answer = await (file ? fetch(MIRROR + file) : env.ASSETS.fetch(request));
    if (url.hostname !== HOST) return answer;
    const response = new Response(answer.body, answer);
    // Without includeSubDomains, for the same reason: dl.paperust.com is read over HTTP.
    response.headers.set("Strict-Transport-Security", "max-age=31536000");
    return response;
  },
};
