const toggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('.site-nav');
const mobile = matchMedia('(max-width: 700px)');

function setMenu(open, returnFocus = false) {
    toggle.setAttribute('aria-expanded', String(open));
    nav.hidden = mobile.matches && !open;
    if (returnFocus) toggle.focus();
}

function syncMenu() {
    toggle.hidden = !mobile.matches;
    setMenu(false);
}

syncMenu();
mobile.addEventListener('change', syncMenu);

toggle.addEventListener('click', () => {
    setMenu(toggle.getAttribute('aria-expanded') !== 'true');
});

document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        setMenu(false, true);
    }
});

document.addEventListener('click', (event) => {
    const link = event.target.closest('a');
    if (link?.getAttribute('href') === location.hash) openLinkedDetails();
    if (toggle.getAttribute('aria-expanded') !== 'true') return;
    if (link && nav.contains(link)) {
        setMenu(false, link.matches('[aria-current="page"]'));
    } else if (!nav.contains(event.target) && !toggle.contains(event.target)) {
        setMenu(false, nav.contains(document.activeElement));
    }
});

if (document.body.dataset.page === 'home') {
    const legacyRoutes = new Map([
        ['experience', 'experience/'],
        ['professional-experience', 'experience/#professional-experience'],
        ['work', 'experience/#professional-experience'],
        ['projects', 'research/#projects'],
        ['about', 'experience/#about'],
        ['teaching-experience', 'experience/#teaching-experience'],
        ['research', 'research/'],
        ['research-experience', 'research/#research-experience'],
        ['education', 'research/#education'],
        ['achievements', 'achievements/'],
        ['awards', 'achievements/#awards'],
        ['certifications', 'achievements/#certifications'],
        ['leadership', 'achievements/#leadership'],
        ['skills', 'experience/#skills'],
    ]);

    function redirectLegacySection() {
        const route = legacyRoutes.get(location.hash.slice(1));
        if (route) location.replace(new URL(route, document.baseURI));
    }

    redirectLegacySection();
    window.addEventListener('hashchange', redirectLegacySection);
}

function openLinkedDetails() {
    const target = document.getElementById(location.hash.slice(1));
    if (target?.id === 'leadership' && target.matches('a')) {
        location.replace(target.href);
    }
    if (target instanceof HTMLDetailsElement && !target.open) {
        target.open = true;
        target.scrollIntoView();
    }
}

openLinkedDetails();
window.addEventListener('hashchange', openLinkedDetails);

const form = document.querySelector('#contact-form');
if (form) {
    const contactLink = document.querySelector('.hero-actions a[href="#contact"]');
    const dropdown = form.closest('details');
    if (contactLink && dropdown) {
        contactLink.addEventListener('click', event => {
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            dropdown.open = true;
            form.elements.name.focus({ preventScroll: true });
            dropdown.scrollIntoView({ block: 'start' });
        });
    }

    const button = form.querySelector('button');
    const status = document.querySelector('#delivery');
    const message = form.elements.message;

    message.addEventListener('input', () => {
        message.setCustomValidity(message.value.trim() ? '' : 'Enter a message.');
    });

    form.addEventListener('submit', async event => {
        event.preventDefault();
        if (button.disabled) return;
        button.disabled = true;
        status.textContent = 'Sending your message…';
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 20000);
        try {
            const response = await fetch(form.action, {
                method: 'POST',
                body: new FormData(form),
                headers: { Accept: 'application/json' },
                signal: controller.signal
            });
            const result = await response.json();
            if (!response.ok || result.success !== true) {
                throw new Error('Submission unconfirmed');
            }
            form.reset();
            status.textContent = 'Thank you. Your message was sent.';
        } catch {
            status.textContent = 'I couldn’t confirm delivery. Please try again or message me on LinkedIn.';
        } finally {
            clearTimeout(timeout);
            button.disabled = false;
        }
    });
}
