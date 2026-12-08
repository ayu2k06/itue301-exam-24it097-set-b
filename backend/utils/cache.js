const NodeCache = require('node-cache');

// One in-memory cache for the whole process. stdTTL = 60 seconds (Task 5a).
const cache = new NodeCache({ stdTTL: 60, checkperiod: 120 });

// Single key, so invalidation is a single cache.del()
const DOCTORS_CACHE_KEY = 'doctors:all';

module.exports = { cache, DOCTORS_CACHE_KEY };
