/*
 * Quantumult X script-response-body
 * Target: cum.st HTML responses
 * Purpose: remove known ad loaders and install popup protection.
 */
(function () {
  var response = (typeof $response !== "undefined") ? $response : null;
  var body = response && response.body;
  if (typeof body !== "string" || !/<html\b/i.test(body)) {
    $done({});
    return;
  }
  var removedScripts = 0;
  // Remove known advertising SDKs.
  body = body.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, function (tag) {
    var isKnownAdLoader =
      /cdn\.ambersequence\.com\//i.test(tag) ||
      /go\.greentrafsa\.com\/smartpop\//i.test(tag) ||
      /excavatenearbywand\.com\/on\.js/i.test(tag) ||
      /data-clocid\s*=\s*["']?2162147/i.test(tag) ||
      /mkocjwhf\s*\(/i.test(tag);
    if (isKnownAdLoader) {
      removedScripts++;
      return "";
    }
    return tag;
  });
  // Install popup protection before site scripts execute.
  var guard = [
    "(function(){",
    "  if (window.__qxPopupGuardInstalled) return;",
    "  window.__qxPopupGuardInstalled = true;",
    // Block window.open().
    "  function blockedOpen(){ return null; }",
    "  try {",
    "    Object.defineProperty(window, 'open', {",
    "      value: blockedOpen,",
    "      writable: false,",
    "      configurable: false",
    "    });",
    "  } catch(e) {",
    "    try { window.open = blockedOpen; } catch(_) {}",
    "  }",
    // Find the nearest anchor element.
    "  function findAnchor(node){",
    "    while(node && node !== document){",
    "      if(node.tagName && node.tagName.toLowerCase() === 'a') return node;",
    "      node = node.parentNode;",
    "    }",
    "    return null;",
    "  }",
    "  function isBlank(el){",
    "    return !!(el && (el.target || '').toLowerCase() === '_blank');",
    "  }",
    // Block synthetic clicks on _blank links.
    "  document.addEventListener('click', function(ev){",
    "    if(ev.isTrusted) return;",
    "    var a = findAnchor(ev.target);",
    "    if(isBlank(a)){",
    "      ev.preventDefault();",
    "      ev.stopPropagation();",
    "      if(ev.stopImmediatePropagation) ev.stopImmediatePropagation();",
    "    }",
    "  }, true);",
    // Block programmatic anchor.click().
    "  try {",
    "    var anchorClick = HTMLAnchorElement.prototype.click;",
    "    HTMLAnchorElement.prototype.click = function(){",
    "      if(isBlank(this)) return;",
    "      return anchorClick.apply(this, arguments);",
    "    };",
    "  } catch(e) {}",
    // Block forms targeting new tabs.
    "  document.addEventListener('submit', function(ev){",
    "    var form = ev.target;",
    "    if(form && form.tagName &&",
    "       form.tagName.toLowerCase() === 'form' && isBlank(form)){",
    "      ev.preventDefault();",
    "      ev.stopPropagation();",
    "      if(ev.stopImmediatePropagation) ev.stopImmediatePropagation();",
    "    }",
    "  }, true);",
    "  try {",
    "    var formSubmit = HTMLFormElement.prototype.submit;",
    "    HTMLFormElement.prototype.submit = function(){",
    "      if(isBlank(this)) return;",
    "      return formSubmit.apply(this, arguments);",
    "    };",
    "  } catch(e) {}",
    "  console.log('[QX popup guard] installed');",
    "})();"
  ].join("\n");
  // Reuse an existing CSP nonce where available.
  var nonceAttr = "";
  try {
    var headers = response.headers || {};
    var csp = "";
    Object.keys(headers).forEach(function(key){
      if(key.toLowerCase() === "content-security-policy"){
        csp += " " + headers[key];
      }
    });
    var nonceMatch = csp.match(/'nonce-([^']+)'/i);
    if(nonceMatch){
      nonceAttr = ' nonce="' +
        nonceMatch[1].replace(/&/g, "&amp;")
                      .replace(/"/g, "&quot;") +
        '"';
    } else if(csp){
      console.log(
        "[QX popup guard] CSP may block inline guard"
      );
    }
  } catch(e) {}
  var injected =
    '<script' + nonceAttr +
    ' data-qx-popup-guard="1">' +
    guard +
    '</script>';
  // Inject at the beginning of <head>.
  var headMatch = body.match(/<head\b[^>]*>/i);
  if(headMatch){
    body = body.replace(
      /<head\b[^>]*>/i,
      function(tag){
        return tag + injected;
      }
    );
  } else {
    var htmlMatch = body.match(/<html\b[^>]*>/i);
    if(htmlMatch){
      body = body.replace(
        /<html\b[^>]*>/i,
        function(tag){
          return tag + injected;
        }
      );
    } else {
      body = injected + body;
    }
  }
  console.log(
    '[QX popup guard] removed ' +
    removedScripts +
    ' known ad loader(s); guard injected'
  );
  $done({ body: body });
})();
