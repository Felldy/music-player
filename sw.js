const CACHE_NAME = "my-player-shell-v1";

const APP_FILES = [
    "./",
    "./index.html",
    "./manifest.json"
];


// ============================================================
// INSTALL
// ============================================================

self.addEventListener(
    "install",
    event => {

        event.waitUntil(

            caches.open(CACHE_NAME)
                .then(cache => {

                    return cache.addAll(
                        APP_FILES
                    );

                })

        );

        self.skipWaiting();

    }
);


// ============================================================
// ACTIVATE
// ============================================================

self.addEventListener(
    "activate",
    event => {

        event.waitUntil(

            caches.keys().then(keys => {

                return Promise.all(

                    keys.map(key => {

                        if (key !== CACHE_NAME) {

                            return caches.delete(key);

                        }

                    })

                );

            })

        );

        self.clients.claim();

    }
);


// ============================================================
// FETCH
// ============================================================

self.addEventListener(
    "fetch",
    event => {

        const request = event.request;

        const url = new URL(request.url);

        // Only handle GET requests.
        if (request.method !== "GET") {
            return;
        }

        // Never cache audio streams or backend requests.
        if (
            url.pathname.includes("/stream") ||
            url.pathname.includes("/get-audio")
        ) {
            return;
        }

        // Never cache external requests.
        if (url.origin !== self.location.origin) {
            return;
        }

        // Navigation: network first, cached shell fallback.
        if (request.mode === "navigate") {

            event.respondWith(

                fetch(request)
                    .then(response => {

                        if (response.ok) {

                            const copy = response.clone();

                            caches.open(CACHE_NAME)
                                .then(cache => {

                                    cache.put(
                                        "./index.html",
                                        copy
                                    );

                                });

                        }

                        return response;

                    })
                    .catch(async () => {

                        const cached =
                            await caches.match(
                                "./index.html"
                            );

                        if (cached) {
                            return cached;
                        }

                        return new Response(
                            "Offline",
                            {
                                status: 503,
                                headers: {
                                    "Content-Type": "text/plain"
                                }
                            }
                        );

                    })

            );

            return;

        }

        // Static application files: cache first.
        event.respondWith(

            caches.match(request)
                .then(cached => {

                    if (cached) {
                        return cached;
                    }

                    return fetch(request)
                        .then(response => {

                            if (response.ok) {

                                const copy =
                                    response.clone();

                                caches.open(CACHE_NAME)
                                    .then(cache => {

                                        cache.put(
                                            request,
                                            copy
                                        );

                                    });

                            }

                            return response;

                        });

                })

        );

    }
);
