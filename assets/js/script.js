/* PORTFOLIO SCRIPT.JS: Kurt Justin Lacuna
   Smooth Scroll | Mobile Nav | Theme Toggle | Active Nav | Demo Reel | Featured Works | Scroll-to-Top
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

    /* ===== THEME (LIGHT / DARK) =====
       The small script in the <head> of index.html already set data-theme before the page painted
       (saved choice first, then the system preference, then Light). This part keeps the toggle
       button in sync, swaps the logo files, saves the visitor's choice, and follows the system
       setting live as long as the visitor has never picked a theme themselves.
       The storage key must match the one in index.html.

       LOGOS: only the image file is switched, never recolored. Give any <img> a
       data-src-dark="path/to/dark-version" attribute and it shows that file in Dark Mode and its
       original src in Light Mode. An <img> without the attribute is left alone. */
    const THEME_KEY = 'theme';
    const htmlElement = document.documentElement;
    const themeToggle = $('#themeToggle');
    const systemDark = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
    const themedLogos = $$('img[data-src-dark]');
    themedLogos.forEach((img) => { img.dataset.srcLight = img.getAttribute('src'); });
    /* Load the Dark Mode logo files in the background so they are ready the moment the theme changes */
    themedLogos.forEach((img) => { if (img.dataset.srcDark) new Image().src = img.dataset.srcDark; });
    const readSavedTheme = () => {
        try {
            const saved = localStorage.getItem(THEME_KEY);
            return saved === 'dark' || saved === 'light' ? saved : null;
        } catch {
            return null; /* storage blocked (private mode etc.): theme just won't persist */
        }
    };

    /* Swaps a logo file. When animate is true the logo fades out, changes file, then fades back in. */
    const swapLogo = (img, wanted, animate) => {
        if (!wanted || img.getAttribute('src') === wanted) return;
        if (!animate) {
            img.setAttribute('src', wanted);
            return;
        }
        clearTimeout(img._fadeTimer);
        /* "important" so the logo fade also plays when the visitor's device has reduced motion turned on */
        img.style.setProperty('transition', 'opacity 0.18s ease', 'important');
        img.style.opacity = '0';
        img._fadeTimer = setTimeout(() => {
            img.setAttribute('src', wanted);
            img.style.opacity = '1';
            setTimeout(() => { img.style.removeProperty('transition'); img.style.opacity = ''; }, 220);
        }, 180);
    };

    const applyTheme = (theme, animate = false) => {
        const isDark = theme === 'dark';
        htmlElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
        themedLogos.forEach((img) => swapLogo(img, isDark ? img.dataset.srcDark : img.dataset.srcLight, animate));
        if (themeToggle) {
            themeToggle.setAttribute('aria-pressed', String(isDark));
            themeToggle.title = isDark ? 'Switch to light mode' : 'Switch to dark mode';
        }
    };

    applyTheme(htmlElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');

    /* The theme-transition class (see style.css) is only on the page for a moment after a click,
       so the colors blend smoothly without slowing down hovers or anything else the rest of the time. */
    let themeTransitionTimer = null;
    const animateThemeChange = () => {
        htmlElement.classList.add('theme-transition');
        clearTimeout(themeTransitionTimer);
        themeTransitionTimer = setTimeout(() => htmlElement.classList.remove('theme-transition'), 800);
    };

    if (themeToggle) {
        themeToggle.addEventListener('click', () => {
            const next = htmlElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';

            if (document.startViewTransition) {
                /* Main animation: the new theme grows as a circle out of the toggle button.
                   The browser snapshots the page before and after, so every color and the logos change together. */
                const box = themeToggle.getBoundingClientRect();
                const x = box.left + box.width / 2;
                const y = box.top + box.height / 2;
                const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
                /* the circle itself is animated in style.css (theme-reveal); these three values place and size it */
                htmlElement.style.setProperty('--tx', `${x}px`);
                htmlElement.style.setProperty('--ty', `${y}px`);
                htmlElement.style.setProperty('--tr', `${radius}px`);
                document.startViewTransition(async () => {
                    applyTheme(next, false);
                    /* wait for the swapped logos to be ready so the new snapshot never shows a blank logo */
                    await Promise.all(themedLogos.map((img) => (img.decode ? img.decode().catch(() => {}) : null)));
                });
            } else {
                /* Fallback: blend the colors and fade the logos */
                animateThemeChange();
                applyTheme(next, true);
            }
            try { localStorage.setItem(THEME_KEY, next); } catch { /* ignore */ }
        });
    }

    if (systemDark && systemDark.addEventListener) {
        systemDark.addEventListener('change', (event) => {
            if (!readSavedTheme()) {
                animateThemeChange();
                applyTheme(event.matches ? 'dark' : 'light', true);
            }
        });
    }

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

        /* Build the thumbnail box and play button so the HTML stays short.
           The play button holds an inline SVG triangle (styled in style.css), not a text character. */
        const wrapper = document.createElement('div');
        wrapper.className = 'work-thumbnail-wrapper';
        wrapper.dataset.label = project ? project.platform : 'Video';
        wrapper.innerHTML = `<img class="work-thumbnail" alt="${title.replace(/"/g, '&quot;')} thumbnail" loading="lazy"><span class="work-play-icon" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><polygon points="8.5 5 8.5 19 19.5 12"/></svg></span>`;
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

    /* ===== FEATURED WORKS CAROUSELS =====
       On small screens (see style.css) each works grid becomes a swipeable row. This builds the
       "1 / 12" counter and the previous/next buttons above each one. On larger screens the
       controls are hidden and the grids stay as normal grids. */
    $$('.works-grid').forEach((grid) => {
        const cards = $$('.work-card', grid);
        if (!cards.length) return;

        const heading = grid.previousElementSibling;
        const label = heading && heading.classList.contains('works-subtitle') ? heading.textContent.trim() : 'projects';

        const controls = document.createElement('div');
        controls.className = 'carousel-controls';
        controls.innerHTML = `
            <span class="carousel-count" aria-live="polite"></span>
            <div class="carousel-buttons">
                <button type="button" class="carousel-btn" data-dir="-1" aria-label="Previous in ${label}">
                    <svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg>
                </button>
                <button type="button" class="carousel-btn" data-dir="1" aria-label="Next in ${label}">
                    <svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M9 18l6-6-6-6"/></svg>
                </button>
            </div>`;
        grid.before(controls);

        const count = $('.carousel-count', controls);
        const prev = $('[data-dir="-1"]', controls);
        const next = $('[data-dir="1"]', controls);
        const padLeft = () => parseFloat(getComputedStyle(grid).paddingLeft) || 0;
        const offsetOf = (card) => card.offsetLeft - padLeft();
        const atEnd = () => grid.scrollLeft + grid.clientWidth >= grid.scrollWidth - 2;

        const currentIndex = () => {
            if (atEnd() && grid.scrollWidth > grid.clientWidth + 2) return cards.length - 1;
            let best = 0;
            cards.forEach((card, i) => {
                if (Math.abs(offsetOf(card) - grid.scrollLeft) < Math.abs(offsetOf(cards[best]) - grid.scrollLeft)) best = i;
            });
            return best;
        };

        const update = () => {
            const index = currentIndex();
            count.textContent = `${index + 1} / ${cards.length}`;
            prev.disabled = index <= 0;
            next.disabled = index >= cards.length - 1;
        };

        const go = (direction) => {
            const target = Math.min(Math.max(currentIndex() + direction, 0), cards.length - 1);
            grid.scrollTo({ left: Math.max(offsetOf(cards[target]), 0), behavior: 'smooth' });
        };
        prev.addEventListener('click', () => go(-1));
        next.addEventListener('click', () => go(1));

        let carouselTicking = false;
        grid.addEventListener('scroll', () => {
            if (carouselTicking) return;
            carouselTicking = true;
            requestAnimationFrame(() => { update(); carouselTicking = false; });
        }, { passive: true });
        window.addEventListener('resize', update);
        update();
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
