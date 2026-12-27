/**
 * Bilibili CDN Proxy
 * Quantumult X - 307 Redirect + CORS
 */

function respond(status, headers, body = "") {
    $done({
        status: status,
        headers: headers,
        body: body
    });
}

function run() {
    if (typeof $request === "undefined" || !$request.url) {
        respond("HTTP/1.1 400 Bad Request", {});
        return;
    }

    const originalUrl = $request.url;

    let parsed;

    try {
        parsed = new URL(originalUrl);
    } catch (e) {
        respond("HTTP/1.1 400 Bad Request", {});
        return;
    }

    const hostname = parsed.hostname.toLowerCase();

    // 检测已经包装过的 URL
    const wrappedUrl =
        parsed.pathname === "/" &&
        /^https?:\/\//i.test(parsed.searchParams.get("url") || "");

    // 防止代理目标再次进入处理流程
    if (
        hostname === "proxy-tf-all-ws.bilivideo.com" ||
        hostname === "httpdns.bilivideo.com" ||
        parsed.pathname.startsWith("/resolve") ||
        hostname === "203.119.206.8" ||
        wrappedUrl
    ) {
        respond(
            "HTTP/1.1 508 Loop Detected",
            { "Content-Type": "text/plain" },
            "Recursive CDN redirect blocked."
        );
        return;
    }

    const corsHeaders = {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
        "Access-Control-Allow-Headers": "*",
        "Access-Control-Expose-Headers": "*"
    };

    // CORS 预检
    if ($request.method === "OPTIONS") {
        respond(
            "HTTP/1.1 200 OK",
            corsHeaders
        );
        return;
    }

    try {
        const encodedUrl = encodeURIComponent(originalUrl);

        const newFullUrl =
            `https://proxy-tf-all-ws.bilivideo.com/?url=${encodedUrl}`;

        respond(
            "HTTP/1.1 307 Temporary Redirect",
            {
                ...corsHeaders,
                "Location": newFullUrl
            }
        );

    } catch (e) {
        console.log(`Bili CDN QX Error: ${e}`);

        respond(
            "HTTP/1.1 500 Internal Server Error",
            {}
        );
    }
}

run();
