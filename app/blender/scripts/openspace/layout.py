"""Open-space museum layout: one configuration shared by geometry, collision and navigation.

Translation of ~/Downloads/Open-Space-walkable-layout.html into metres:
  * The HTML x axis (time, 2006 left -> 2046 right, NOW = 2026) becomes Blender +X.
  * The HTML y axis (domains stacked, entrance at the bottom) becomes Blender +Y, i.e.
    "deeper into the museum". glTF export maps Blender (x, y, z) -> runtime (x, z, -y), so
    walking deeper is runtime -Z (the same direction as the Hall's Collection portal).
  * PATH . 2026 is the chronological spine crossing every domain at x = 0.
  * Each domain is a continuous gallery street; every year is a physical bay (alcove +
    plinth) rather than a room. Past bays (x < 0) are solid stone; future bays (x > 0) are
    slatted, matching the HTML's solid-vs-dashed timeline.
  * Passages cross the planted courts between domains (HTML PASSAGES); the challenge
    chapter on the path (HTML ch2) gets a physical entrance at the end of the spine.

Edit the CONFIG block to re-proportion the space; everything downstream is derived.
Pure python: importable by Blender scripts and by plain python3 tools.
"""
import math

# ---------------------------------------------------------------- CONFIG
YEAR_FIRST, YEAR_LAST, YEAR_NOW = 2006, 2046, 2026
M_PER_YEAR = 3.6                 # bay pitch along the chronology (full span = 41 bays = 147.6 m)
SEGMENT_YEARS = (2022, 2030)     # the bays built by this module (inclusive)

ENTRY_DEPTH = 4.0                # foyer between the entrance and the first domain
DOMAIN_DEPTH = 10.0              # each gallery street, wall to wall
COURT_DEPTH = 4.0                # planted court between two domains
APRON_DEPTH = 5.5                # forecourt of the challenge entrances
NICHE_DEPTH = 1.1                # how far year alcoves cut back into the domain's far wall
PATH_HALF = 2.8                  # half-width of the 2026 spine
PASSAGE_HALF = 1.3               # half-width of a cross-domain passage

# Proposed grouping of the ten thematic collections (catalog.ts ids). PROPOSAL for CODEX/KIMI;
# not wired into data.
DOMAINS = [
    dict(id="D1", name="Living Systems", themes=["health", "water-food", "climate"]),
    dict(id="D2", name="Knowledge and Making", themes=["ai", "energy-materials", "space"]),
    dict(id="D3", name="Shared Worlds", themes=["cities", "education", "cooperation", "culture"]),
]
# Passages: year (bay centre) and the index of the court they cross (0 = D1|D2, 1 = D2|D3).
PASSAGES = [dict(id="P1", year=2023, court=0), dict(id="P2", year=2029, court=1)]
# Challenge chapters (nuit baa "Open Space.html" CONFIG, 2026-12-04): ch1 Museum breach above D3 on the
# past side, reached by its own link; ch2 Doc Agent at the top of the spine. Euro Tunnel is NOT a gallery.
CHAPTERS = [dict(id="ch1", name="Museum breach", on_path=False), dict(id="ch2", name="Doc Agent", on_path=True)]

# ---------------------------------------------------------------- derived


def x_of(year):
    return (year - YEAR_NOW) * M_PER_YEAR


SEG_X0 = x_of(SEGMENT_YEARS[0]) - M_PER_YEAR / 2
SEG_X1 = x_of(SEGMENT_YEARS[1]) + M_PER_YEAR / 2
FRONT_Y = -0.5
WALL_T = 0.32


def _bands():
    y = FRONT_Y + ENTRY_DEPTH
    out = []
    for i, d in enumerate(DOMAINS):
        out.append(dict(d, y0=y, y1=y + DOMAIN_DEPTH, index=i))
        y += DOMAIN_DEPTH + (COURT_DEPTH if i < len(DOMAINS) - 1 else 0)
    return out


BANDS = _bands()
COURTS = [dict(id=f"C{i + 1}", y0=BANDS[i]["y1"], y1=BANDS[i + 1]["y0"]) for i in range(len(BANDS) - 1)]
BACK_Y = BANDS[-1]["y1"] + APRON_DEPTH
YEARS = list(range(SEGMENT_YEARS[0], SEGMENT_YEARS[1] + 1))

for p in PASSAGES:
    p["x"] = x_of(p["year"])
    c = COURTS[p["court"]]
    p["y0"], p["y1"] = c["y0"], c["y1"]

INSTALLATION_2026 = (0.0, (BANDS[1]["y0"] + BANDS[1]["y1"]) / 2)   # centre of D2 on the spine


def wall_gaps(band):
    """x-intervals where a domain's far wall is open: the spine and any passage leaving it."""
    gaps = [(-PATH_HALF - 0.2, PATH_HALF + 0.2)]
    for p in PASSAGES:
        if COURTS[p["court"]]["y0"] == band["y1"]:
            gaps.append((p["x"] - PASSAGE_HALF - 0.15, p["x"] + PASSAGE_HALF + 0.15))
    return sorted(gaps)


def planter_gaps(court):
    gaps = [(-PATH_HALF - 0.2, PATH_HALF + 0.2)]
    for p in PASSAGES:
        if COURTS[p["court"]] is court:
            gaps.append((p["x"] - PASSAGE_HALF - 0.15, p["x"] + PASSAGE_HALF + 0.15))
    return sorted(gaps)


def open_runs(x0, x1, gaps):
    runs, cur = [], x0
    for a, b in gaps:
        if b <= cur or a >= x1:
            continue
        if a > cur:
            runs.append((cur, a))
        cur = max(cur, b)
    if cur < x1:
        runs.append((cur, x1))
    return runs


# ---- Annexes from the nuit baa reference (outside the domain streets, never inside a layer) ----
# The prototype places ch1 at 2015-2022 and the door of the past at 2009-2014. Those years are not built yet,
# so this segment puts both at its own past edge (the 2022|2023 bay boundary) and keeps the topology:
#   ch1 : beyond the challenge apron (= above D3), own amber link, isolated portal chamber
#   door: beyond the entrance facade (= below D1), own ink link, isolated pavilion; locked until ch1 completes
LINK_HALF = 1.3
ANNEX_X = x_of(2022.5)
CH1_ANNEX = dict(x=ANNEX_X, link=3.0, room_w=5.6, room_d=4.0, h=4.6, portal_half=1.15, portal_h=3.0)
DOOR_ANNEX = dict(x=ANNEX_X, wall_y=-0.7, link=3.0, ante_w=4.8, ante_d=3.4, beyond_w=3.2, beyond_d=1.8,
                  h=4.0, door_half=0.8, door_h=2.8)
# The guide stands in D2 on the future side, on the timeline line (prototype: D2, ~2044). Interim: 2030 bay.
GUIDE_YEAR = 2030

# Branching columns: (x, y, branch count, spread radius, yaw offset in degrees).
# Placed in courts, foyer and apron so they never obstruct a gallery street or the spine.
COLUMNS = [
    (-7.0, FRONT_Y + 1.7, 4, 3.6, 20.0),
    (7.0, FRONT_Y + 1.7, 4, 3.6, -20.0),
    (-6.3, COURTS[0]["y0"] + COURT_DEPTH / 2, 4, 4.4, 0.0),
    (6.3, COURTS[0]["y0"] + COURT_DEPTH / 2, 4, 4.4, 45.0),
    (-6.3, COURTS[1]["y0"] + COURT_DEPTH / 2, 4, 4.4, 45.0),
    (5.4, COURTS[1]["y0"] + COURT_DEPTH / 2, 3, 4.0, 0.0),
    (-7.5, BANDS[-1]["y1"] + APRON_DEPTH * 0.55, 3, 3.8, 90.0),
    (7.5, BANDS[-1]["y1"] + APRON_DEPTH * 0.55, 3, 3.8, 90.0),
]

# Irregular skylight apertures: (cx, cy, base radius, lobes, seed). Shapes are seeded blobs.
SKYLIGHTS = [
    (INSTALLATION_2026[0], INSTALLATION_2026[1], 3.3, 4, 11),       # over the 2026 ring
    (-11.0, COURTS[0]["y0"] + 2.0, 1.9, 3, 21),
    (12.0, COURTS[0]["y0"] + 2.0, 1.7, 3, 22),
    (-12.6, COURTS[1]["y0"] + 2.0, 1.8, 3, 23),
    (12.6, COURTS[1]["y0"] + 2.0, 1.9, 3, 24),
    (-9.5, BANDS[0]["y0"] + 4.2, 1.5, 3, 31),
    (9.0, BANDS[2]["y0"] + 5.0, 1.6, 3, 32),
    (0.0, FRONT_Y + 2.0, 2.2, 3, 41),                                 # entrance oculus
    (0.0, BANDS[-1]["y1"] + 2.6, 1.6, 3, 42),                         # over challenge forecourt
]

CEILING_BASE = 6.4


def ceiling_height(x, y, np=None):
    """Mean height of the membrane underside (metres). Works on floats or numpy arrays."""
    m = np if np is not None else math
    exp, sin, cos = m.exp, m.sin, m.cos
    h = CEILING_BASE + 0.55 * sin(x / 4.1 + 0.6) * cos(y / 3.4 - 0.2) + 0.35 * sin((x + y) / 6.3)
    h = h + 1.9 * exp(-(((y - FRONT_Y) / 3.2) ** 2))                       # monumental entrance canopy
    ix, iy = INSTALLATION_2026
    h = h + 1.5 * exp(-((x - ix) ** 2 + (y - iy) ** 2) / (2 * 4.2 ** 2))   # vault over 2026
    for cx, cy, *_ in COLUMNS:                                             # membrane flows down onto columns
        h = h - 1.25 * exp(-((x - cx) ** 2 + (y - cy) ** 2) / (2 * 2.3 ** 2))
    return h


GUIDE_SPOT = (x_of(GUIDE_YEAR) - 0.6, BANDS[1]["y0"] + 3.0)

# Annex derived coordinates (Blender XY): y grows deeper into the museum.
DOOR_ANNEX.update(link_y0=DOOR_ANNEX["wall_y"], link_y1=DOOR_ANNEX["wall_y"] - DOOR_ANNEX["link"])
DOOR_ANNEX.update(ante_y1=DOOR_ANNEX["link_y1"] - DOOR_ANNEX["ante_d"])      # door plane
DOOR_ANNEX.update(beyond_y1=DOOR_ANNEX["ante_y1"] - DOOR_ANNEX["beyond_d"])
CH1_ANNEX.update(link_y0=BACK_Y, link_y1=BACK_Y + CH1_ANNEX["link"])
CH1_ANNEX.update(room_y1=CH1_ANNEX["link_y1"] + CH1_ANNEX["room_d"])

SEG_BOUNDS = dict(x0=SEG_X0, x1=SEG_X1, y0=FRONT_Y, y1=BACK_Y)
