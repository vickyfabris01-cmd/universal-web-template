// @ts-check
/**
 * Levelled logger with redaction of sensitive keys.
 * @typedef {'debug'|'info'|'warn'|'error'|'silent'} LogLevel
 * @typedef {{level: Exclude<LogLevel,'silent'>, message: string, context: Record<string, any>, time: string}} LogEntry
 * @typedef {(entry: LogEntry) => void} LogSink
 */

/** @type {Record<LogLevel, number>} */
const order = { debug: 10, info: 20, warn: 30, error: 40, silent: 99 };
const SENSITIVE = /pass(word)?|token|secret|authorization|api[-_]?key|cookie|credit|card|cvv|ssn/i;

/** Returns a copy with sensitive values masked. Handles nesting and cycles. */
export function redact(value, seen = new WeakSet(), depth = 0) {
  if (value === null || typeof value !== 'object') return value;
  if (seen.has(value) || depth > 6) return '[Circular]';
  seen.add(value);
  if (value instanceof Error)
    return { name: value.name, message: value.message, stack: value.stack };
  if (Array.isArray(value)) return value.map((v) => redact(v, seen, depth + 1));
  /** @type {Record<string, any>} */
  const out = {};
  for (const [k, v] of Object.entries(value)) {
    out[k] = SENSITIVE.test(k) ? '[REDACTED]' : redact(v, seen, depth + 1);
  }
  return out;
}

/** @type {LogSink} */
export const consoleSink = ({ level, message, context, time }) => {
  const method = level === 'debug' ? 'debug' : level;
  const args = Object.keys(context).length ? [message, context] : [message];
  console[method](`[${time}] ${level.toUpperCase()}`, ...args);
};

/** A sink that stores entries, useful in tests. */
export function createMemorySink() {
  /** @type {LogEntry[]} */
  const entries = [];
  /** @type {LogSink} */
  const sink = (entry) => {
    entries.push(entry);
  };
  return Object.assign(sink, { entries });
}

/**
 * @param {{level?: LogLevel, sinks?: LogSink[], context?: Record<string, any>}} [options]
 */
export function createLogger(options = {}) {
  const { level = 'info', sinks = [consoleSink], context = {} } = options;

  /** @param {Exclude<LogLevel,'silent'>} lvl @param {string} message @param {Record<string, any>} [extra] */
  function emit(lvl, message, extra = {}) {
    if (order[lvl] < order[level]) return;
    const entry = {
      level: lvl,
      message,
      context: redact({ ...context, ...extra }),
      time: new Date().toISOString(),
    };
    for (const sink of sinks) {
      try {
        sink(entry);
      } catch {
        /* a failing sink must never break the app */
      }
    }
  }

  return {
    level,
    /** @param {string} m @param {Record<string, any>} [c] */
    debug: (m, c) => emit('debug', m, c),
    /** @param {string} m @param {Record<string, any>} [c] */
    info: (m, c) => emit('info', m, c),
    /** @param {string} m @param {Record<string, any>} [c] */
    warn: (m, c) => emit('warn', m, c),
    /** @param {string} m @param {Record<string, any>|unknown} [c] */
    error: (m, c) => emit('error', m, c instanceof Error ? { error: c } : /** @type {any} */ (c)),
    /** @param {Record<string, any>} extra */
    child: (extra) => createLogger({ level, sinks, context: { ...context, ...extra } }),
  };
}

function defaultLevel() {
  /** @type {Record<string, any>} */
  const env = import.meta.env ?? {};
  const configured = env.VITE_LOG_LEVEL;
  if (configured && configured in order) return /** @type {LogLevel} */ (configured);
  if (env.MODE === 'test') return 'silent';
  return env.PROD ? 'warn' : 'debug';
}

/** App-wide logger. Create children with logger.child({ module: 'billing' }). */
export const logger = createLogger({ level: defaultLevel() });
