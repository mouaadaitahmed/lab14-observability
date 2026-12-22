const crypto = require('crypto');
const { normalizeRoute } = require('./metrics');

function traceIdFromTraceparent(traceparent) {
  if (typeof traceparent !== 'string') {
    return undefined;
  }
  const parts = traceparent.trim().split('-');
  if (parts.length < 4) {
    return undefined;
  }
  const traceId = parts[1].toLowerCase();
  if (!/^[0-9a-f]{32}$/.test(traceId) || /^0+$/.test(traceId)) {
    return undefined;
  }
  return traceId;
}

function levelForStatus(status) {
  if (status >= 500) {
    return 'error';
  }
  if (status >= 400) {
    return 'warn';
  }
  return 'info';
}

function requestLogger(req, res, next) {
  const incomingId = req.get ? req.get('X-Request-Id') : req.headers['x-request-id'];
  const requestId = incomingId && String(incomingId).trim()
    ? String(incomingId).trim()
    : crypto.randomUUID();

  req.id = requestId;
  req.requestId = requestId;
  res.setHeader('X-Request-Id', requestId);

  const traceId = traceIdFromTraceparent(
    req.get ? req.get('traceparent') : req.headers.traceparent
  );
  const start = process.hrtime.bigint();
  let logged = false;

  res.on('finish', () => {
    if (logged) {
      return;
    }
    logged = true;
    const entry = {
      timestamp: new Date().toISOString(),
      level: levelForStatus(res.statusCode),
      service: 'express-api',
      request_id: requestId,
      method: req.method,
      route: normalizeRoute(req),
      status: res.statusCode,
      duration_ms: Number((Number(process.hrtime.bigint() - start) / 1e6).toFixed(3))
    };
    if (traceId) {
      entry.trace_id = traceId;
    }
    console.log(JSON.stringify(entry));
  });

  return next();
}

module.exports = { requestLogger, traceIdFromTraceparent };
