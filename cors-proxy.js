const http = require('http');

const LISTEN_PORT = 18081;
const TARGET_HOST = '127.0.0.1';
const TARGET_PORT = 18080;

function setCorsHeaders(res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}

const server = http.createServer((req, res) => {
    setCorsHeaders(res);

    if (req.method === 'OPTIONS') {
        res.statusCode = 204;
        res.end();
        return;
    }

    const proxyReq = http.request(
        {
            host: TARGET_HOST,
            port: TARGET_PORT,
            path: req.url,
            method: req.method,
            headers: {
                ...req.headers,
                host: `${TARGET_HOST}:${TARGET_PORT}`
            }
        },
        (proxyRes) => {
            res.statusCode = proxyRes.statusCode || 500;

            for (const [key, value] of Object.entries(proxyRes.headers)) {
                if (typeof value !== 'undefined' && key.toLowerCase() !== 'access-control-allow-origin') {
                    res.setHeader(key, value);
                }
            }

            setCorsHeaders(res);
            proxyRes.pipe(res);
        }
    );

    proxyReq.on('error', (err) => {
        // Keep 200 here so browser console does not emit noisy "Failed to load resource" errors
        // when backend is temporarily unavailable. Frontend handles `proxy_error` as offline mode.
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json');
        res.end(
            JSON.stringify({
                success: false,
                proxy_error: true,
                error: `Proxy error: ${err.message}`
            })
        );
    });

    req.pipe(proxyReq);
});

server.listen(LISTEN_PORT, () => {
    console.log(`CORS proxy listening on http://127.0.0.1:${LISTEN_PORT}`);
    console.log(`Forwarding requests to http://${TARGET_HOST}:${TARGET_PORT}`);
});
