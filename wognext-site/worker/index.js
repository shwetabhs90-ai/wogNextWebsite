// The site is static: Cloudflare's asset server answers everything (wrangler.jsonc). It answers a Range
// request with 200 and the whole file, and Safari won't play a <video> unless the server answers 206. So
// the films alone (run_worker_first: /assets/*.mp4) come through here, and this slices them:
//   bytes=a-b, bytes=a- and bytes=-n get 206 with Content-Range; a range past the end gets 416;
//   anything else (several ranges, a malformed header, an If-Range that no longer matches) gets the whole
//   file with 200, which the HTTP spec allows. Every other path never reaches this code.

export default {
  async fetch(request, env) {
    const range = request.headers.get("Range");
    const getOrHead = request.method === "GET" || request.method === "HEAD";
    if (!range || !getOrHead) return ranged(await env.ASSETS.fetch(request));

    const headers = new Headers(request.headers);
    headers.delete("Range");
    headers.delete("If-Range");
    const res = await env.ASSETS.fetch(new Request(request.url, { method: "GET", headers }));
    if (res.status !== 200) return res; // 304 from a revalidation, 404, ...

    const ifRange = request.headers.get("If-Range");
    if (ifRange && ifRange !== res.headers.get("ETag")) return ranged(res, request.method);

    const body = await res.arrayBuffer();
    const size = body.byteLength;
    const want = parse(range, size);
    if (want === null) return ranged(new Response(body, res), request.method);

    const out = new Headers(res.headers);
    out.set("Accept-Ranges", "bytes");
    out.delete("Content-Encoding");
    if (want === "unsatisfiable") {
      out.set("Content-Range", `bytes */${size}`);
      out.set("Content-Length", "0");
      return new Response(null, { status: 416, headers: out });
    }
    const [start, end] = want;
    out.set("Content-Range", `bytes ${start}-${end}/${size}`);
    out.set("Content-Length", String(end - start + 1));
    return new Response(request.method === "HEAD" ? null : body.slice(start, end + 1), { status: 206, headers: out });
  },
};

/** One byte range, as [start, end] inclusive; "unsatisfiable" past the end; null to ignore the header. */
function parse(header, size) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!m || (m[1] === "" && m[2] === "")) return null;
  if (m[1] === "") {
    const n = Number(m[2]); // the last n bytes
    if (n === 0) return "unsatisfiable";
    return [Math.max(0, size - n), size - 1];
  }
  const start = Number(m[1]);
  if (start >= size) return "unsatisfiable";
  const end = m[2] === "" ? size - 1 : Math.min(Number(m[2]), size - 1);
  return end < start ? null : [start, end];
}

/** The whole file, saying ranges are welcome (Safari asks for one only when it sees this). */
function ranged(res, method = "GET") {
  const out = new Response(method === "HEAD" ? null : res.body, res);
  out.headers.set("Accept-Ranges", "bytes");
  return out;
}
