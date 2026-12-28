
/**
 * Bilibili CDN Proxy
 * Loon - 307 Redirect + CORS
 */

function doneResponse(status, headers, body) {
    $done({
        response: {
            status: status,
            headers: headers,
            body: body || ""
        }
    });
}

function run() {
    if (typeof $request === "undefined" || !$request.url) {
        $done({});
        return;
    }

    const originalUrl = $request.url;

    // 解析请求主机名和路径
    const match = originalUrl.match(
        /^https?:\/\/([^\/?#]+)(\/[^?#]*)?(?:\?([^#]*))?/i
    );

    if (!match) {
        $done({});
        return;
    }

    const hostname = match[1]
        .replace(/:\d+$/, "")
        .toLowerCase();

    const path = match[2] || "/";
    const query = match[3] || "";

    // 排除代理自身、HTTPDNS、非目标 static 资源
    const excluded =
        hostname === "proxy-tf-all-ws.bilivideo.com" ||
        hostname === "httpdns.bilivideo.com" ||
        hostname === "203.119.206.8" ||
        /^upos-sz-static[^.]*\.bilivideo\.com$/.test(hostname) ||
        /^\/resolve(?:\/|$)/i.test(path);

    // 已经包装过的 URL 不再处理
    const wrappedUrl =
        path === "/" &&
        /(?:^|&)url=/i.test(query);

    if (excluded || wrappedUrl) {
        $done({});
        return;
    }

    // CORS 预检请求
    if ($request.method &&
        $request.method.toUpperCase() === "OPTIONS") {

        doneResponse(200, {
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
            "Access-Control-Allow-Headers": "*",
            "Access-Control-Expose-Headers": "*"
        }, "");

        return;
    }

    try {
        const encodedUrl = encodeURIComponent(originalUrl);

        const newFullUrl =
            "https://proxy-tf-all-ws.bilivideo.com/?url=" +
            encodedUrl;

        doneResponse(307, {
            "Location": newFullUrl,
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "GET, OPTIONS",
            "Access-Control-Expose-Headers": "*"
        }, "");

    } catch (e) {
        console.log("Bili CDN Loon Error: " + e);
        $done({});
    }
}

run();
