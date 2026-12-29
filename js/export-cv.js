async function loadSection(root, path, selector) {
    const response = await fetch(new URL(path, root), { cache: 'no-store' });
    if (!response.ok) throw new Error('Unable to load ' + path);
    const page = new DOMParser().parseFromString(await response.text(), 'text/html');
    const section = page.querySelector(selector);
    if (!section) throw new Error('Missing content on ' + path);

    const profiles = page.querySelectorAll('.social-links a[aria-label]');
    if (profiles.length) {
        const links = page.createElement('p');
        profiles.forEach((link, index) => {
            if (index) links.append(' · ');
            link.textContent = link.getAttribute('aria-label');
            links.append(link);
        });
        section.append(links);
    }
    section.querySelectorAll('[hidden], .hero-actions, img, script').forEach(node => node.remove());
    section.querySelectorAll('details').forEach(entry => { entry.open = true; });
    section.querySelectorAll('a[href]').forEach(link => {
        link.href = new URL(link.getAttribute('href'), response.url).href;
    });
    return section;
}

function writePDF(sections, jsPDF) {
    const pdf = new jsPDF({ unit: 'pt', format: 'letter', compress: true });
    const margin = 44;
    const width = pdf.internal.pageSize.getWidth() - 2 * margin;
    const bottom = pdf.internal.pageSize.getHeight() - margin;
    let y = margin;

    function write(text, size, bold, url) {
        if (!text) return;
        pdf.setFont('helvetica', bold ? 'bold' : 'normal');
        pdf.setFontSize(size);
        pdf.setTextColor(url ? '#14685c' : '#16262b');
        const lines = pdf.splitTextToSize(text, width);
        const lineHeight = size * 1.35;
        const space = bold ? 10 : 4;
        const reserve = bold ? 32 : 0;
        if (y + space + lines.length * lineHeight + reserve > bottom) {
            pdf.addPage();
            y = margin;
        }
        y += space;
        for (const line of lines) {
            y += lineHeight;
            pdf.text(line, margin, y);
            if (url) pdf.link(margin, y - size, pdf.getTextWidth(line), lineHeight, { url });
        }
    }

    const headings = { H1: 22, H2: 16, H3: 12, H4: 11, SUMMARY: 12 };
    for (const section of sections) {
        for (const node of section.querySelectorAll('h1,h2,h3,h4,summary,p,li,a')) {
            if (node.matches('li p, p a, li a')) continue;
            const content = node.cloneNode(true);
            content.querySelectorAll('ul,ol').forEach(list => list.remove());
            const links = [...content.querySelectorAll('a')];
            links.forEach(link => link.remove());
            const text = [...content.childNodes].map(child => child.textContent.trim())
                .join(' ').replace(/\s+/g, ' ').trim().replace(/^[· ]+|[· ]+$/g, '');
            const size = headings[node.tagName];
            const url = node.matches('a') ? node.href : undefined;
            write(text, size || 10.5, Boolean(size), url);
            for (const link of links) write(link.textContent.trim(), 10, false, link.href);
        }
    }
    pdf.setProperties({ title: sections[0].querySelector('h1').textContent + ' – CV' });
    const download = document.createElement('a');
    const url = URL.createObjectURL(pdf.output('blob'));
    download.href = url;
    download.download = 'MoJa-Ardestani-CV.pdf';
    document.body.append(download);
    download.click();
    download.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
}

async function exportCV(button) {
    const root = new URL(button.dataset.exportCv, document.baseURI);
    const [, ...sections] = await Promise.all([
        import(new URL('js/jspdf.umd.min.js', root)),
        loadSection(root, './', '.hero-copy'),
        loadSection(root, 'experience/', 'main'),
        loadSection(root, 'research/', 'main'),
        loadSection(root, 'achievements/', 'main')
    ]);
    writePDF(sections, window.jspdf.jsPDF);
}

document.querySelectorAll('[data-export-cv]').forEach(button => {
    button.addEventListener('click', async () => {
        button.disabled = true;
        button.textContent = 'Preparing CV…';
        try {
            await exportCV(button);
        } catch {
            window.alert('The CV could not load all pages. Please try again.');
        } finally {
            button.textContent = 'Export CV';
            button.disabled = false;
        }
    });
});
