/* PORTFOLIO SCRIPT.JS: Kurt Justin Lacuna
   Smooth Scroll | Mobile Nav | Active Nav | Fade-In | Demo Reel | Featured Works | Scroll-to-Top
   You never need to edit this file to add a project. */

document.addEventListener('DOMContentLoaded', () => {
    const siteHeader = document.querySelector('.site-header');
    const navToggle = document.getElementById('navToggle');
    const navLinks = document.getElementById('navLinks');
    const navLinkItems = document.querySelectorAll('.nav-link');
    const allSections = document.querySelectorAll('main section[id]');
    const getHeaderOffset = () => (siteHeader ? siteHeader.offsetHeight : 0);

    /* ===== SMOOTH SCROLL ===== */
    let scrollFrame = null;
    const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

    const animateScrollTo = (targetY, duration = 700) => {
        cancelAnimationFrame(scrollFrame);
        const startY = window.pageYOffset;
        const startTime = performance.now();
        const step = (now) => {
            const progress = Math.max(0, Math.min((now - startTime) / duration, 1));
            window.scrollTo(0, startY + (targetY - startY) * ease(progress));
            if (progress < 1) scrollFrame = requestAnimationFrame(step);
        };
        scrollFrame = requestAnimationFrame(step);
    };

    const smoothScrollToTarget = (selector) => {
        const target = document.querySelector(selector);
        if (!target) return;
        const margin = parseInt(getComputedStyle(target).scrollMarginTop || '0', 10);
        const y = target.getBoundingClientRect().top + window.pageYOffset - getHeaderOffset() - margin;
        animateScrollTo(Math.max(y, 0));
    };

    navLinkItems.forEach((link) => {
        link.addEventListener('click', (event) => {
            const href = link.getAttribute('href');
            if (href && href.startsWith('#')) {
                event.preventDefault();
                smoothScrollToTarget(href);
            }
        });
    });

    document.querySelectorAll('.hero-cta-button, .scroll-indicator').forEach((el) => {
        el.addEventListener('click', (event) => {
            event.preventDefault();
            smoothScrollToTarget('#demo-reel');
        });
    });

    /* ===== MOBILE NAVIGATION ===== */
    const setMobileNav = (open) => {
        if (!navToggle || !navLinks) return;
        navLinks.classList.toggle('is-open', open);
        navToggle.classList.toggle('is-active', open);
        navToggle.setAttribute('aria-expanded', String(open));
    };
    if (navToggle) {
        navToggle.addEventListener('click', () => setMobileNav(!navToggle.classList.contains('is-active')));
    }
    navLinkItems.forEach((link) => link.addEventListener('click', () => setMobileNav(false)));

    /* ===== ACTIVE NAVIGATION HIGHLIGHT ===== */
    let bounds = [];
    let activeId = null;

    const measureSections = () => {
        bounds = Array.from(allSections).map((section) => {
            const top = section.getBoundingClientRect().top + window.pageYOffset;
            return { id: section.id, top, bottom: top + section.offsetHeight };
        });
    };

    const setActive = (id) => {
        if (id === activeId) return;
        activeId = id;
        navLinkItems.forEach((link) => {
            const isActive = link.getAttribute('href') === `#${id}`;
            link.style.color = isActive ? 'var(--color-accent)' : '';
            link.style.fontWeight = isActive ? '700' : '';
        });
    };

    const updateActiveNav = () => {
        if (!bounds.length) return;
        if (window.innerHeight + window.pageYOffset >= document.documentElement.scrollHeight - 2) {
            setActive(bounds[bounds.length - 1].id);
            return;
        }
        const viewTop = window.pageYOffset + getHeaderOffset();
        const viewBottom = window.pageYOffset + window.innerHeight;
        const overlap = (s) => Math.max(0, Math.min(s.bottom, viewBottom) - Math.max(s.top, viewTop));
        const best = bounds.reduce((a, b) => (overlap(b) > overlap(a) ? b : a));
        if (!overlap(best)) return;
        const current = bounds.find((s) => s.id === activeId);
        /* 8% buffer stops the highlight flickering between two sections */
        if (current && overlap(best) <= overlap(current) + (viewBottom - viewTop) * 0.08) return;
        setActive(best.id);
    };

    /* ===== FADE-IN ANIMATIONS ===== */
    /* threshold 0 so a very tall Featured Works section can't stay invisible on phones */
    const fadeObserver = new IntersectionObserver((entries) => {
        entries.forEach((e) => e.target.classList.toggle('is-visible', e.isIntersecting));
    }, { threshold: 0, rootMargin: '0px 0px -80px 0px' });

    allSections.forEach((section) => {
        if (section.id === 'hero') return;
        section.classList.add('fade-section');
        fadeObserver.observe(section);
    });

    const hero = document.querySelector('.hero-section');
    if (hero) {
        hero.classList.add('hero-fade-init');
        requestAnimationFrame(() => requestAnimationFrame(() => hero.classList.add('is-loaded')));
    }

    /* ===== DEMO REEL AUTOPLAY =====
       Plays with sound when half the video is on screen, pauses when scrolled away.
       If the browser blocks sound, it waits for the visitor to press play (never muted).
       If the visitor pauses it, it stays paused. */
    const reel = document.querySelector('.demo-reel-video');
    if (reel) {
        reel.playsInline = true; /* stops iPhones forcing full screen */
        let inView = false;
        let pausedByViewer = false;
        reel.addEventListener('pause', () => { if (inView && !reel.ended) pausedByViewer = true; });
        reel.addEventListener('play', () => { pausedByViewer = false; });

        new IntersectionObserver(([entry]) => {
            inView = entry.intersectionRatio >= 0.5;
            if (!inView) reel.pause();
            else if (!pausedByViewer && !reel.ended) reel.play().catch(() => {});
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
        const img = card.querySelector('.work-thumbnail');
        const wrapper = card.querySelector('.work-thumbnail-wrapper');
        if (!img || !wrapper) return;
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

    document.querySelectorAll('.work-card').forEach((card) => {
        const project = readProject(card);
        const titleElement = card.querySelector('.work-title');
        const title = titleElement ? titleElement.textContent.trim() : 'project';
        const isShort = card.hasAttribute('data-short-url');
        const custom = card.dataset.thumbnail;
        const img = card.querySelector('.work-thumbnail');
        const wrapper = card.querySelector('.work-thumbnail-wrapper');
        if (img) img.alt = `${title} thumbnail`;

        const platformElement = card.querySelector('.work-platform');
        if (platformElement) platformElement.textContent = project ? project.platform : '';
        if (wrapper) wrapper.dataset.label = project ? project.platform : 'Video';

        const viewsElement = card.querySelector('.work-views');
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

        card.style.cursor = 'pointer';
        card.setAttribute('aria-label', `Watch ${title} on ${project.platform}`);

        const open = () => window.open(project.link, '_blank', 'noopener,noreferrer');
        const setHover = (on) => () => card.classList.toggle('is-active-card', on);
        card.addEventListener('mouseenter', setHover(true));
        card.addEventListener('mouseleave', setHover(false));
        card.addEventListener('focus', setHover(true));
        card.addEventListener('blur', setHover(false));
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
    Object.assign(topButton.style, {
        position: 'fixed', bottom: '2rem', right: '2rem', width: '44px', height: '44px',
        borderRadius: '50%', border: 'none', backgroundColor: '#8B0000', color: '#FFFFFF',
        fontSize: '1.1rem', cursor: 'pointer', boxShadow: '0 8px 24px rgba(0, 0, 0, 0.14)',
        opacity: '0', visibility: 'hidden', transform: 'translateY(12px)',
        transition: 'opacity 0.3s ease, transform 0.3s ease, visibility 0.3s ease', zIndex: '999'
    });
    document.body.appendChild(topButton);
    topButton.addEventListener('click', () => smoothScrollToTarget('#hero'));

    const toggleTopButton = () => {
        const show = window.scrollY > 500;
        topButton.style.opacity = show ? '1' : '0';
        topButton.style.visibility = show ? 'visible' : 'hidden';
        topButton.style.transform = show ? 'translateY(0)' : 'translateY(12px)';
    };

    /* ===== SHARED SCROLL / RESIZE HANDLING ===== */
    let ticking = false;
    window.addEventListener('scroll', () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
            toggleTopButton();
            updateActiveNav();
            ticking = false;
        });
    }, { passive: true });
    window.addEventListener('resize', measureSections);

    measureSections();
    toggleTopButton();
    updateActiveNav();
});
