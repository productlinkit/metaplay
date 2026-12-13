# Subset the Uicons icon font to the icons the site uses.
# Writes metaplay/uicons/webfonts/uicons-rr-subset.woff2 and metaplay/uicons/css/uicons-rr-subset.css.
# Run from the repo root after adding a new fi-rr-* icon:  python3 tools/subset-icons.py
# Needs: pip install fonttools brotli
import re, subprocess
from fontTools import subset

SRC_CSS = 'metaplay/uicons/css/uicons-regular-rounded.min.css'
SRC_FONT = 'metaplay/uicons/webfonts/uicons-regular-rounded.woff2'
OUT_FONT = 'metaplay/uicons/webfonts/uicons-rr-subset.woff2'
OUT_CSS = 'metaplay/uicons/css/uicons-rr-subset.css'

css = open(SRC_CSS).read()
icons = dict(re.findall(r'\.fi-rr-([a-z0-9-]+):before\{content:"\\([0-9a-f]+)"\}', css))

files = subprocess.run(['git', 'ls-files', '*.html', '*.js'], capture_output=True, text=True).stdout.split()
files = [f for f in files if not f.startswith(('vendor/', 'metaplay/js/'))]
used = set()
for f in files:
    t = open(f, errors='ignore').read()
    used |= set(re.findall(r'fi-rr-([a-z0-9-]+)', t))
    # Files that build the class from a variable (fi('gift'), `fi-rr-${name}`): any quoted icon name counts
    if re.search(r'fi-rr-\$\{|fi\(', t):
        used |= set(re.findall(r"""['"`]([a-z0-9-]+)['"`]""", t))
keep = sorted(used & icons.keys())

opts = subset.Options()
opts.flavor = 'woff2'
opts.layout_features = []
font = subset.load_font(SRC_FONT, opts)
s = subset.Subsetter(opts)
s.populate(unicodes=[int(icons[k], 16) for k in keep])
s.subset(font)
subset.save_font(font, OUT_FONT, opts)

base = ('@font-face{font-family:"uicons-regular-rounded";src:url(/metaplay/uicons/webfonts/uicons-rr-subset.woff2) format("woff2");font-display:block}'
        'i[class^=fi-rr-]:before,i[class*=" fi-rr-"]:before,span[class^=fi-rr-]:before,span[class*=fi-rr-]:before'
        '{font-family:uicons-regular-rounded!important;font-style:normal;font-weight:normal!important;font-variant:normal;'
        'text-transform:none;line-height:1;-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale}')
open(OUT_CSS, 'w').write(base + ''.join(f'.fi-rr-{k}:before{{content:"\\{icons[k]}"}}' for k in keep) + '\n')
print(f'{len(keep)} icons kept')
