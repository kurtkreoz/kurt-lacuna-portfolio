/* PORTFOLIO SCRIPT.JS: Kurt Justin Lacuna
   Mobile Nav | Active Nav | Demo Reel | Featured Works | Scroll-to-Top
   You never need to edit this file to add a project. */

document.addEventListener('DOMContentLoaded', () => {
    const $ = (selector, root = document) => root.querySelector(selector);
    const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

    /* Shared state for smooth scrolling and the active nav highlight */
    let scrollFrame = null;   /* id of the running glide animation, or null */
    let navLocked = false;    /* true while a glide runs, so the highlight doesn't flicker through every section on the way */
    let onGlideEnd = () => {}; /* hook: the Demo Reel uses it to start playing only after a glide finishes */
    const isAtBottom = () => window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;

    /* ===== SMOOTH SCROLL =====
       Every link that points to a #section glides there and stops exactly
       under the sticky header, so the section's top edge (like the black
       Demo Reel band) is the first thing you see. */
    const header = $('.site-header');
    /* Same glide as the older version of this site: fixed 0.7s, gentle quadratic ease in-out */
    const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

    const targetPosition = (target) => {
        const margin = parseInt(getComputedStyle(target).scrollMarginTop || '0', 10) || 0;
        return Math.max(target.getBoundingClientRect().top + window.pageYOffset - (header ? header.offsetHeight : 0) - margin, 0);
    };

    const scrollToTarget = (target, duration = 700) => {
        if (scrollFrame !== null) cancelAnimationFrame(scrollFrame);
        navLocked = true;
        setActive(target.id); /* highlight the destination right away */

        const startY = window.pageYOffset;
        const endY = targetPosition(target);
        const startTime = performance.now();
        const step = (now) => {
            const progress = Math.max(0, Math.min((now - startTime) / duration, 1));
            window.scrollTo(0, startY + (endY - startY) * ease(progress));
            if (progress < 1) {
                scrollFrame = requestAnimationFrame(step);
            } else {
                scrollFrame = null;
                navLocked = false;
                onGlideEnd();
            }
        };
        scrollFrame = requestAnimationFrame(step);
    };

    /* Stop the glide if the visitor takes over (wheel, touch, scrollbar drag or scroll keys),
       then re-sync the highlight to wherever they are */
    const stopGlide = () => {
        if (scrollFrame === null) return;
        cancelAnimationFrame(scrollFrame);
        scrollFrame = null;
        navLocked = false;
        syncActive();
        onGlideEnd();
    };
    const scrollKeys = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ']);
    ['wheel', 'touchstart', 'mousedown'].forEach((type) =>
        window.addEventListener(type, stopGlide, { passive: true }));
    window.addEventListener('keydown', (event) => { if (scrollKeys.has(event.key)) stopGlide(); }, { passive: true });

    $$('a[href^="#"]').forEach((link) => {
        link.addEventListener('click', (event) => {
            const target = document.getElementById(link.getAttribute('href').slice(1));
            if (!target) return;
            event.preventDefault();
            scrollToTarget(target);
        });
    });

    /* ===== MOBILE NAVIGATION ===== */
    const navToggle = $('#navToggle');
    const navLinks = $('#navLinks');
    const setNav = (open) => {
        navLinks.classList.toggle('is-open', open);
        navToggle.classList.toggle('is-active', open);
        navToggle.setAttribute('aria-expanded', String(open));
    };
    navToggle.addEventListener('click', () => setNav(!navLinks.classList.contains('is-open')));
    $$('.nav-link').forEach((link) => link.addEventListener('click', () => setNav(false)));

    /* ===== ACTIVE NAVIGATION HIGHLIGHT =====
       A nav link covers the section in its href, plus any extra sections listed in
       data-sections (e.g. "Services & Software" covers both #services and #software). */
    const navLinkList = $$('.nav-link');
    const navMap = new Map(); /* section id -> nav link */
    navLinkList.forEach((link) => {
        const ids = (link.dataset.sections || link.getAttribute('href').slice(1)).split(/\s+/).filter(Boolean);
        ids.forEach((id) => navMap.set(id, link));
    });
    const setActive = (id) => {
        const current = navMap.get(id);
        navLinkList.forEach((link) => link.classList.toggle('is-active', link === current));
    };

    /* Highlight whichever section sits on the same middle line the observer watches */
    const syncActive = () => {
        if (isAtBottom()) return setActive('contact');
        const line = window.innerHeight * 0.475;
        const current = $$('main section[id]').find((section) => {
            const rect = section.getBoundingClientRect();
            return rect.top <= line && rect.bottom > line;
        });
        if (current) setActive(current.id);
    };

    const sectionObserver = new IntersectionObserver((entries) => {
        if (navLocked) return; /* a glide is running; the destination is already highlighted */
        entries.forEach((entry) => {
            if (entry.isIntersecting) setActive(isAtBottom() ? 'contact' : entry.target.id);
        });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('main section[id]').forEach((section) => sectionObserver.observe(section));

    /* ===== DEMO REEL AUTOPLAY =====
       Plays with sound when half the video is on screen, pauses when scrolled away.
       If the browser blocks sound, it waits for the visitor to press play (never muted).
       If the visitor pauses it, it stays paused. */
    const reel = $('.demo-reel-video');
    if (reel) {
        reel.playsInline = true;
        let inView = false;
        let pausedByViewer = false;
        reel.addEventListener('pause', () => { if (inView && !reel.ended) pausedByViewer = true; });
        reel.addEventListener('play', () => { pausedByViewer = false; });

        /* Never starts playback in the middle of a nav glide (starting a video can stall the page);
           it starts right after the glide ends if the reel is on screen. */
        const tryPlay = () => {
            if (inView && !navLocked && !pausedByViewer && !reel.ended) reel.play().catch(() => {});
        };
        onGlideEnd = tryPlay;

        new IntersectionObserver(([entry]) => {
            inView = entry.intersectionRatio >= 0.5;
            if (!inView) reel.pause();
            else tryPlay();
        }, { threshold: [0, 0.5] }).observe(reel);
    }

    /* ===== FEATURED WORKS =====
       data-youtube="..."    long-form YouTube video (URL or video ID)
       data-short-url="..."  Instagram Reel, TikTok or YouTube Shorts URL
       data-views="1.2M"     optional
       data-thumbnail="..."  optional image path, overrides the automatic thumbnail */

    const parseUrl = (value) => {
        try {
            const text = value.trim();
            const url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
            return url.protocol === 'https:' || url.protocol === 'http:' ? url : null;
        } catch {
            return null;
        }
    };

    const isHost = (url, domain) => url.hostname === domain || url.hostname.endsWith(`.${domain}`);

    const getYouTubeId = (value) => {
        const text = value.trim();
        if (/^[\w-]{11}$/.test(text)) return text;
        const url = parseUrl(text);
        if (!url) return null;
        let id = null;
        if (isHost(url, 'youtu.be')) {
            id = url.pathname.split('/')[1];
        } else if (isHost(url, 'youtube.com')) {
            id = url.searchParams.get('v') || (url.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]+)/) || [])[1];
        }
        return /^[\w-]{11}$/.test(id || '') ? id : null;
    };

    /* Returns { platform, link, youtubeId } or null for a bad URL */
    const readProject = (card) => {
        const isShort = card.hasAttribute('data-short-url');
        const source = (isShort ? card.dataset.shortUrl : card.dataset.youtube) || '';
        const youtubeId = getYouTubeId(source);
        if (!isShort) {
            return youtubeId && { platform: 'YouTube', youtubeId, link: `https://www.youtube.com/watch?v=${youtubeId}` };
        }
        const url = parseUrl(source);
        if (!url) return null;
        if (isHost(url, 'instagram.com') && /\/(reels?|p|tv)\/[\w-]+/.test(url.pathname)) {
            return { platform: 'Instagram', link: url.href };
        }
        if (isHost(url, 'tiktok.com') && url.pathname.length > 1) {
            return { platform: 'TikTok', link: url.href };
        }
        if (youtubeId) return { platform: 'YouTube Shorts', youtubeId, link: url.href };
        return null;
    };

    /* Tries each image in turn; shows the placeholder if all of them fail */
    const showThumbnail = (card, sources) => {
        const img = $('.work-thumbnail', card);
        const wrapper = $('.work-thumbnail-wrapper', card);
        const queue = sources.filter(Boolean);

        const next = () => {
            const src = queue.shift();
            wrapper.classList.toggle('is-fallback', !src);
            img.hidden = !src;
            if (!src) {
                img.removeAttribute('src');
                return;
            }
            /* hqdefault has black bars; CSS uses this class to crop them on vertical cards */
            wrapper.classList.toggle('is-letterboxed', src.endsWith('/hqdefault.jpg'));
            img.src = src;
        };

        img.onerror = next;
        /* YouTube sends a tiny 120px grey image when a size doesn't exist */
        img.onload = () => {
            if (img.src.includes('/maxresdefault.') && img.naturalWidth <= 120) next();
        };
        next();
    };

    /* TikTok's public oEmbed endpoint: no key or login needed */
    const fetchTikTokThumbnail = async (link) => {
        try {
            const response = await fetch(`https://www.tiktok.com/oembed?url=${encodeURIComponent(link)}`);
            if (!response.ok) return null;
            return (await response.json()).thumbnail_url || null;
        } catch {
            return null;
        }
    };

    $$('.work-card').forEach((card) => {
        const project = readProject(card);
        const titleElement = $('.work-title', card);
        const title = titleElement ? titleElement.textContent.trim() : 'project';
        const isShort = card.hasAttribute('data-short-url');
        const custom = card.dataset.thumbnail;

        /* Build the thumbnail box and play button so the HTML stays short */
        const wrapper = document.createElement('div');
        wrapper.className = 'work-thumbnail-wrapper';
        wrapper.dataset.label = project ? project.platform : 'Video';
        wrapper.innerHTML = `<img class="work-thumbnail" alt="${title.replace(/"/g, '&quot;')} thumbnail" loading="lazy"><span class="work-play-icon" aria-hidden="true">&#9658;</span>`;
        card.prepend(wrapper);

        const platformElement = $('.work-platform', card);
        if (platformElement) platformElement.textContent = project ? project.platform : '';

        const viewsElement = $('.work-views', card);
        if (viewsElement) {
            const views = (card.dataset.views || '').trim();
            viewsElement.textContent = views ? `${views} views` : '';
        }

        if (project && project.youtubeId) {
            const base = `https://img.youtube.com/vi/${project.youtubeId}`;
            showThumbnail(card, [custom, isShort && `${base}/maxresdefault.jpg`, `${base}/hqdefault.jpg`]);
        } else {
            showThumbnail(card, [custom]);
            if (!custom && project && project.platform === 'TikTok') {
                fetchTikTokThumbnail(project.link).then((src) => src && showThumbnail(card, [src]));
            }
            /* Instagram's oEmbed no longer returns thumbnails, so it keeps the placeholder */
        }

        if (!project) {
            console.warn(`Check the video URL for "${title}"`);
            card.removeAttribute('tabindex');
            card.removeAttribute('role');
            return;
        }

        card.setAttribute('aria-label', `Watch ${title} on ${project.platform}`);
        const open = () => window.open(project.link, '_blank', 'noopener,noreferrer');
        card.addEventListener('click', open);
        card.addEventListener('keydown', (event) => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                open();
            }
        });
    });

    /* ===== SCROLL-TO-TOP BUTTON ===== */
    const topButton = document.createElement('button');
    topButton.type = 'button';
    topButton.className = 'scroll-to-top-button';
    topButton.setAttribute('aria-label', 'Scroll back to top');
    topButton.innerHTML = '&#8593;';
    document.body.appendChild(topButton);
    topButton.addEventListener('click', () => scrollToTarget($('#hero')));

    let ticking = false;
    const onScroll = () => {
        topButton.classList.toggle('is-shown', window.scrollY > 500);
        /* The last section can be too short to reach the middle of the screen */
        if (!navLocked && isAtBottom()) setActive('contact');
        ticking = false;
    };
    window.addEventListener('scroll', () => {
        if (!ticking) {
            ticking = true;
            requestAnimationFrame(onScroll);
        }
    }, { passive: true });
    onScroll();
    setActive('hero');
});
