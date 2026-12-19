// Keeps the public movie list in memory so most visits skip the database.
// The list is dropped whenever a movie or genre is changed through the API,
// and refreshed at least every minute.
const MAX_AGE = 60 * 1000;

function createMovieCache(fetchMovies, maxAge = MAX_AGE) {
  let movies = null;
  let loadedAt = 0;
  let loading = null;
  let version = 0;

  return {
    async get() {
      if (movies && Date.now() - loadedAt < maxAge) return movies;

      // Visitors arriving together share one database query.
      if (!loading) {
        const startedAt = version;
        const request = fetchMovies()
          .then((result) => {
            // Don't keep a list that was read before a change was saved.
            if (startedAt === version) {
              movies = result;
              loadedAt = Date.now();
            }
            return result;
          })
          .finally(() => {
            if (loading === request) loading = null;
          });

        loading = request;
      }

      return loading;
    },

    clear() {
      version += 1;
      movies = null;
      loading = null;
    },
  };
}

// Express middleware: clears the cache just before a change is confirmed.
const clearAfterChanges = (cache) => (req, res, next) => {
  if (req.method === "GET" || req.method === "HEAD" || req.method === "OPTIONS") {
    return next();
  }

  const end = res.end;
  res.end = function (...args) {
    cache.clear();
    return end.apply(this, args);
  };

  next();
};

module.exports = { createMovieCache, clearAfterChanges };
