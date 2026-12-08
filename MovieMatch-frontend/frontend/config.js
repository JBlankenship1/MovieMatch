"use strict";

// Point deployed pages to the Render backend while keeping localhost for local development.
(function () {
    if (window.MOVIEMATCH_API_URL) return;
    const { protocol, hostname } = window.location;
    const isLocal =
        protocol === "file:" ||
        !hostname ||
        hostname === "localhost" ||
        hostname === "127.0.0.1" ||
        hostname === "::1" ||
        hostname === "[::1]";

    window.MOVIEMATCH_API_URL = isLocal
        ? "http://localhost:8000"
        : "https://moviematch-t01a.onrender.com";
})();
