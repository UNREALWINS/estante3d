"""Separate the immutable catalogue key from per-copy user state."""
import re

CATALOG = (
    "ATARI_SPINE_RATIOS", "FULL_SCAN_INFO", "N64_SHAPES",
    "NES_ARCHIVE_FRONTS", "NINTENDO_SPINE_RATIOS", "PS1_SPINE_RATIOS",
    "PS3_NEW_FRONTS", "SS_ADAPTIVE_RATIOS", "SS_CATALOG", "SS_MEDIA",
    "VERIFIED_ORIGINAL_FRONTS", "WRAPS",
)
KEY = r"(?:ovrKey\([a-zA-Z_$][\w$]*\)|key|k)"
LOOKUP = re.compile(r"\b(" + "|".join(CATALOG) + r")\[(" + KEY + r")\]")
ENRICH = re.compile(r"(\(window\.__ENRICH__\|\|\{\}\)\[)(ovrKey\([^)]*\)|key|k)(\])")

def patch_catalog_lookups(s):
    s = LOOKUP.sub(lambda m: f"{m[1]}[catalogKeyForId({m[2]})]", s)
    return ENRICH.sub(lambda m: f"{m[1]}catalogKeyForId({m[2]}){m[3]}", s)

def patch_html(s):
    s, n = re.subn(r"(\b(?:function|const|let|var)\s+)ovrKey\b", r"\1legacyOvrKey", s)
    assert n == 1, f"Esperada uma definição da chave original; encontradas {n}"
    marker = "const ALL = (window.__GAMES__||[]).map"
    assert s.count(marker) == 1
    helpers = """
function ovrKey(g){return g.instance_id||legacyOvrKey(g);}
function catalogKeyForId(id){return String(id).replace(/#exemplar-\\d+$/,"");}
"""
    s = s.replace(marker, helpers + marker, 1)
    s = patch_catalog_lookups(s)
    # Source data remains shared, but every manually saved field uses the copy ID.
    # Preserve the old unsuffixed key for the first copy, with no fallback to it.
    anchor = "function applyEnrichment(g){"
    assert s.count(anchor) == 1
    s = s.replace(anchor, anchor + 'if(g.copy_total>1){const chip=document.createElement("span");chip.className="chip";chip.textContent="Exemplar "+g.copy_no+" de "+g.copy_total;document.getElementById("dChips").appendChild(chip);}', 1)
    return s
