(function () {
  var body = $response && $response.body;

  if (typeof body !== "string" || body.length === 0 || !/<html\b/i.test(body)) {
    $done({});
    return;
  }

  var removed = 0;

  var cleaned = body.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, function (tag) {
    var hasCFAsyncFlag = /data-cfasync=["']false["']/i.test(tag);

    var isPopunderBootstrap = hasCFAsyncFlag &&
      /WebAssembly|AGFzbQE|mkocjwhf|data-clocid=["']2162147["']/i.test(tag);

    var isSmartPop = /SCSpotScript|greentrafsa\.com\/smartpop/i.test(tag);

    if (isPopunderBootstrap || isSmartPop) {
      removed++;
      return "";
    }

    return tag;
  });

  var removedLinks = 0;

  cleaned = cleaned.replace(/<a\b[\s\S]*?<\/a\s*>/gi, function (anchor) {
    if (/svc\.velvetloom\.net\/api\/link|s\.smartfloralab\.com\/v1\/d\.php/i.test(anchor)) {
      removedLinks++;
      return "";
    }
    return anchor;
  });

  if (cleaned !== body) {
    console.log("[popup-clean-cumst] removed " + removed +
      " ad loader script(s), " + removedLinks + " direct ad link(s)");
    $done({ body: cleaned });
  } else {
    console.log("[popup-clean-cumst] no matching ad loader found; response unchanged");
    $done({});
  }
})();
