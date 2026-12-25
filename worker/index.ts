// Runs before the static assets: paperust.com answers over HTTPS only, and www.paperust.com
// redirects to it. The zone-wide "Always Use HTTPS" setting must stay off, because the X3 and X4
// download updates from dl.paperust.com over plain HTTP.

const HOST = "paperust.com";
const WWW = `www.${HOST}`;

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
    const asset = await env.ASSETS.fetch(request);
    if (url.hostname !== HOST) return asset;
    const response = new Response(asset.body, asset);
    // Without includeSubDomains, for the same reason: dl.paperust.com is read over HTTP.
    response.headers.set("Strict-Transport-Security", "max-age=31536000");
    return response;
  },
};
