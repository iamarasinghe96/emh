"""Build a self-contained static clone of a Shopify page.

Usage: python3 build.py <source.html> <out_dir> <page_name.html>
Downloads every asset the page references from the store's CDN, rewrites the
URLs to local files, and strips tracking / checkout / third-party scripts.
"""
import hashlib
import os
import re
import subprocess
import sys

SRC, OUT, PAGE = sys.argv[1], sys.argv[2], sys.argv[3]
HOST = 'echmodularhomes.com.au'
ASSETS = os.path.join(OUT, 'assets')
os.makedirs(ASSETS, exist_ok=True)

cache = {}


def fetch(url):
    """Download url once; return local filename (relative to assets/) or None."""
    if url in cache:
        return cache[url]
    base = os.path.basename(url.split('?')[0]) or 'file'
    base = re.sub(r'[^A-Za-z0-9._-]', '_', base)
    stem, ext = os.path.splitext(base)
    name = f"{stem[:60]}-{hashlib.md5(url.encode()).hexdigest()[:6]}{ext}"
    path = os.path.join(ASSETS, name)
    if not os.path.exists(path):
        r = subprocess.run(['curl', '-sfL', '--max-time', '60', '-o', path, url])
        if r.returncode != 0:
            print('FAILED', url)
            cache[url] = None
            return None
    cache[url] = name
    return name


def absolute(u):
    u = u.replace('&amp;', '&')
    if u.startswith('//'):
        return 'https:' + u
    if u.startswith('/'):
        return f'https://{HOST}' + u
    return u


# Shopify image URLs: one download per image (at a large width) serves every srcset entry.
IMG_RE = re.compile(r'(?:https?:)?//(?:%s|cdn\.shopify\.com)(/(?:s/files/[^"\'\s?)]+|cdn/shop/files/[^"\'\s?)]+))(\?[^"\'\s)]*)?' % re.escape(HOST))
# Other CDN assets (theme css/js, fonts, theme images)
ASSET_RE = re.compile(r'(?:https?:)?//(?:%s|cdn\.shopify\.com)(/cdn/(?:shop/t/|fonts/)[^"\'\s)]+)' % re.escape(HOST))


def rewrite_images(text, prefix):
    def rep(m):
        path, query = m.group(1), (m.group(2) or '').replace('&amp;', '&')
        q = re.sub(r'(^\?|&)width=\d+', '', query)
        q = q.lstrip('?&')
        url = f'https://{HOST}{path}?{q}&width=1920' if q else f'https://{HOST}{path}?width=1920'
        name = fetch(url) or fetch(absolute(path + (('?' + q) if q else '')))
        return prefix + name if name else m.group(0)
    return IMG_RE.sub(rep, text)


def rewrite_css(css_text):
    # Fonts/images inside css are referenced relative to the css file or absolutely
    def rep(m):
        u = m.group(2).strip('\'"')
        if u.startswith('data:'):
            return m.group(0)
        if not u.startswith(('http', '//', '/')):
            u = f'//{HOST}/cdn/shop/t/4/assets/' + u
        name = fetch(absolute(u))
        return f'url({m.group(1)}{name}{m.group(1)})' if name else m.group(0)
    return re.sub(r'url\((["\']?)([^)"\']+)\1\)', rep, css_text)


def rewrite_assets(text, prefix):
    def rep(m):
        url = absolute(m.group(0))
        name = fetch(url)
        if not name:
            return m.group(0)
        if name.endswith('.css') or '.css' in url.split('?')[0]:
            p = os.path.join(ASSETS, name)
            with open(p, encoding='utf-8', errors='ignore') as f:
                css = f.read()
            if not css.startswith('/*localized*/'):
                css = '/*localized*/' + rewrite_css(css)
                with open(p, 'w', encoding='utf-8') as f:
                    f.write(css)
        return prefix + name
    return ASSET_RE.sub(rep, text)


html = open(SRC, encoding='utf-8').read()

# --- strip scripts that only make sense on the live store (tracking, checkout, apps) ---
KEEP_INLINE = ("window.theme = window.theme", "document.body.className += \" loaded\"")
KEEP_SRC = ('theme.js', 'vendor-scripts')


def script_filter(m):
    attrs, body = m.group(1), m.group(2)
    src = re.search(r'src="([^"]+)"', attrs)
    if src:
        return m.group(0) if any(k in src.group(1) for k in KEEP_SRC) else ''
    if 'application/ld+json' in attrs:
        return ''
    if any(k in body for k in KEEP_INLINE):
        return m.group(0)
    return ''


html = re.sub(r'<script\b([^>]*)>(.*?)</script>', script_filter, html, flags=re.S)
# preconnect/prefetch, external styles we don't need
html = re.sub(r'<link[^>]*rel="(?:preconnect|dns-prefetch|prefetch|preload|modulepreload|canonical|alternate)"[^>]*>', '', html)
html = re.sub(r'<link[^>]*href=["\'][^"\'>]*(?:unpkg\.com|xotiny|portable-wallets|country-flags|xo-gallery)[^>]*>', '', html)
html = re.sub(r'<meta[^>]*(?:og:|twitter:|shopify-checkout|shopify-digital-wallet)[^>]*>', '', html)

html = rewrite_images(html, 'assets/')
html = rewrite_assets(html, 'assets/')
# url() inside CSS custom properties resolves against the stylesheet that uses it (assets/)
html = re.sub(r'(--url[A-Za-z0-9]*:\s*url\()assets/', r'\1', html)

# Relative store links -> keep pointing at the live site so nav still works in the demo
html = re.sub(r'href="/(?!/)', f'href="https://{HOST}/', html)
html = re.sub(r'action="/(?!/)', f'action="https://{HOST}/', html)

# The account icon opens the client portal prototype instead of Shopify's
# customer login, and is shown on mobile too (the theme hides it there).
ACCOUNT_OLD = f'class="site-nav__link site-nav__link--icon medium-down--hide" href="https://{HOST}/account"'
assert html.count(ACCOUNT_OLD) == 1, 'account link not found'
html = html.replace(ACCOUNT_OLD, 'class="site-nav__link site-nav__link--icon" href="portal/" title="My Home: client portal"')
html = re.sub(r'(href="portal/"[^>]*>.*?<span class="icon__fallback-text">)\s*Log in\s*(</span>)', r'\1My Home portal\2', html, count=1, flags=re.S)

# This copy is hosted publicly (GitHub Pages): keep it out of search results and
# label it clearly so nobody mistakes it for the company's official website.
html = html.replace('<head>', '<head>\n<meta name="robots" content="noindex, nofollow">', 1)
DEMO_NOTICE = (
    '<div class="demo-notice" style="background:#fff4c2;color:#3d3400;font:13px/1.4 system-ui,sans-serif;'
    'text-align:center;padding:6px 12px;border-bottom:1px solid #e6d784;position:relative;z-index:30;">'
    'Prototype for discussion only &mdash; not the official ECH Modular Homes website. '
    f'Visit <a href="https://{HOST}/" style="color:inherit;text-decoration:underline;">{HOST}</a>.'
    '</div>'
)
html = re.sub(r'(<body\b[^>]*>)', lambda m: m.group(1) + '\n' + DEMO_NOTICE, html, count=1)

with open(os.path.join(OUT, PAGE), 'w', encoding='utf-8') as f:
    f.write(html)
print('assets downloaded:', sum(1 for v in cache.values() if v))
