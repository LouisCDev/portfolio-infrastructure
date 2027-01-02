// Viewer-response function: adds the security headers the CloudFront Free plan can't set through a
// custom response headers policy (the managed policy still adds nosniff, frame options and
// referrer policy). Kept in sync with what the site and its apps load; see docs in the README.
var CONNECT = [
    "'self'",
    'https://odr5c4s5cjnmluj2mnem3itgeq0mrqmh.lambda-url.us-east-2.on.aws', // Cadence API
    'https://dksd2fdxtzxb237dhhymkh444m0fwsbr.lambda-url.us-east-2.on.aws', // Relay API
    'wss://w7totyskfh.execute-api.us-east-2.amazonaws.com' // Quorum WebSocket API
].join(' ');

// These two single-file demo pages are deployed from their own repositories with inline scripts.
var INLINE_SCRIPT_PAGES = ['/status', '/status.html', '/relay-demo', '/relay-demo.html'];

function csp(uri) {
    var script = INLINE_SCRIPT_PAGES.indexOf(uri) !== -1 ? "'self' 'unsafe-inline'" : "'self'";
    return [
        "default-src 'self'",
        'script-src ' + script,
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: blob:",
        "font-src 'self' data:",
        'connect-src ' + CONNECT,
        "media-src 'self' blob:",
        "worker-src 'self' blob:",
        'frame-src https://www.google.com', // the click-to-load map on the home page
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
        "frame-ancestors 'self'",
        'upgrade-insecure-requests'
    ].join('; ');
}

var PERMISSIONS = 'accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=(), browsing-topics=()';

function handler(event) {
    var response = event.response;
    var headers = response.headers;
    headers['content-security-policy'] = { value: csp(event.request.uri) };
    headers['permissions-policy'] = { value: PERMISSIONS };
    headers['strict-transport-security'] = { value: 'max-age=63072000; includeSubDomains' };
    headers['cross-origin-opener-policy'] = { value: 'same-origin' };
    return response;
}
