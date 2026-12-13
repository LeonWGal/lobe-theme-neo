"""Build the curated PromptPicker catalog (`data/prompt.json`) from booru tag groups and TagComplete CSVs."""

from __future__ import annotations

import csv
import json
import re
from pathlib import Path
from typing import Any

EXTENSION_FOLDER = Path(__file__).resolve().parents[2]
EXTENSIONS_ROOT = EXTENSION_FOLDER.parent
TAGS_DIR = EXTENSION_FOLDER / "assets" / "autocomplete" / "tags"
OUTPUT_FILE = EXTENSION_FOLDER / "data" / "prompt.json"

UNDERSCORE_EXCLUSIONS = {
    "0_0", "(o)_(o)", "+_+", "+_-", "._.", "<o>_<o>", "<|>_<|>", "=_=", ">_<",
    "3_3", "6_9", ">_o", "@_@", "^_^", "o_o", "u_u", "x_x", "|_|", "||_||",
    ";_;", "t_t", "q_q", "v_v", "-_-", "^_~",
}

NOISE_TAGS = {
    "commentary", "commentary request", "english commentary", "chinese commentary",
    "korean commentary", "japanese commentary", "symbol-only commentary",
    "partial commentary", "bad id", "bad pixiv id", "bad twitter id", "bad link",
    "bad source", "md5 mismatch", "lossless-lossy", "lossy-lossless",
    "check translation", "translation request", "partially translated",
    "poorly translated", "reverse translation", "translated", "hard-translated",
    "hard-translated (non-english)", "check commentary", "ranguage",
    "open in internet explorer", "open in winamp", "exif thumbnail surprise",
    "thumbnail surprise", "has bad revision", "has artifacted revision",
    "has censored revision", "has cropped revision", "has downscaled revision",
    "has lossy revision", "has watermarked revision", "pixel-perfect duplicate",
    "missing thumbnail", "solid color thumbnail", "third-party extraction",
    "third-party edit", "tagme", "tag me", "commission", "character request",
    "character counter request", "gender request", "pixiv id", "filename",
    "archive", "revision", "detexted",
}

NSFW_PATTERNS = re.compile(
    r"(?<![a-z])(?:"
    r"nsfw|explicit|uncensored|nipples?|areolae?|pussy|clitoris|penis|testicles?|urethra|"
    r"anus|butt hole|cum|semen|fellatio|blowjob|cunnilingus|paizuri|handjob|footjob|"
    r"sex|sexual(?:ly)?|bdsm|bondage|genitals?|vaginal|anal|ejaculat\w*|orgasm\w*|"
    r"erect|erection|futanari|1futa|pubic hair|nude|nudity|naked|topless|bottomless|"
    r"panties|underwear|lingerie|bra|upskirt|pantyshot|ahegao|torogao|bohegao"
    r")(?![a-z])"
)

CORE_QUALITY_TAGS = [
    ("masterpiece", 5),
    ("best quality", 5),
    ("good quality", 5),
    ("normal quality", 5),
    ("highres", 5),
    ("absurdres", 5),
    ("incredibly absurdres", 5),
    ("official art", 5),
    ("anime screenshot", 5),
    ("score_9", 5),
    ("score_8", 5),
    ("score_7", 5),
    ("score_6", 5),
    ("score_5", 5),
    ("score_4", 5),
    ("score_3", 5),
    ("score_2", 5),
    ("score_1", 5),
    ("safe", 5),
    ("sensitive", 5),
    ("nsfw", 5),
    ("explicit", 5),
]

CORE_NEGATIVE_TAGS = [
    ("worst quality", 5),
    ("low quality", 5),
    ("normal quality", 5),
    ("lowres", 5),
    ("bad anatomy", 0),
    ("bad hands", 0),
    ("bad feet", 0),
    ("bad proportions", 0),
    ("extra digits", 0),
    ("missing fingers", 0),
    ("anatomical nonsense", 0),
    ("error", 0),
    ("artistic error", 0),
    ("bad reflection", 0),
    ("jpeg artifacts", 5),
    ("blurry", 0),
    ("watermark", 5),
    ("third-party watermark", 5),
    ("signature", 0),
    ("text", 0),
    ("username", 0),
    ("artist name", 5),
    ("twitter username", 0),
    ("patreon username", 5),
    ("cropped", 0),
    ("sketch", 0),
    ("unfinished", 0),
    ("censored", 5),
    ("mosaic censoring", 5),
    ("bar censor", 0),
    ("ai-generated", 5),
    ("duplicate", 5),
    ("typo", 5),
    ("worst", 5),
]

CORE_ERA_TAGS = [
    ("newest", 5),
    ("recent", 5),
    ("mid", 5),
    ("early", 5),
    ("old", 5),
    *[("year " + str(y), 5) for y in range(2026, 2004, -1)],
    ("10s", 0),
    ("00s", 0),
    ("90s", 0),
    ("80s", 0),
]

EXTRA_ERA_YEARS = ["year " + str(y) for y in range(2004, 1990, -1)]

# Uncovered high-frequency umbrella/color tags from Danbooru & Gelbooru CSVs mapped to their natural attribute
UMBRELLA_TAGS: dict[str, list[str]] = {
    "characterCount": [
        "1girl", "solo", "1boy", "2girls", "multiple girls", "2boys", "multiple boys",
        "sole female", "sole male", "boys only", "chibi", "chibi only", "virtual youtuber",
        "1futa", "otoko no ko", "milf", "no humans", "age difference", "size difference",
    ],
    "focus": ["female focus", "male focus", "solo focus"],
    "hairStyles": [
        "ponytail", "braid", "hair bun", "very short hair", "short hair", "medium hair",
        "long hair", "very long hair", "absurdly long hair", "hair past waist",
        "shoulder-length hair", "official alternate hairstyle",
    ],
    "eyes": [
        "bangs between eyes", "one eye closed", "eyes closed", "one eye covered",
        "bright pupils", "colored sclera", "tearing up",
    ],
    "expressionsAndMouth": [
        "closed mouth", "tongue out", "teeth", "upper teeth only", "bared teeth",
        "fang", "fangs", "lip fang", "saliva", "mole", "mole under eye",
        "mole under mouth", "facial mark", "freckles", "light blush", "soft smile",
        "shame (embarassment)",
    ],
    "bodyParts": [
        "bellybutton", "navel", "shiny skin", "skindentation", "toned", "big muscles",
        "pecs", "scar on face", "sweat", "breath",
    ],
    "wingsEarsTail": [
        "horns", "demon horns", "dragon horns", "black horns", "halo",
        "animal ear fluff", "fox tail", "horse tail", "multiple tails",
        "fox girl", "horse girl",
    ],
    "clothingMain": [
        "white shirt", "black shirt", "blue shirt", "red shirt", "grey shirt",
        "white dress", "black dress", "blue dress", "red dress", "purple dress",
        "short dress", "frilled dress", "china dress",
        "black skirt", "blue skirt", "white skirt", "red skirt", "grey skirt",
        "frilled skirt", "skirt set", "black jacket", "white jacket", "blue jacket",
        "grey jacket", "brown jacket", "hooded jacket", "black vest",
        "black pants", "black shorts", "denim", "white apron", "frilled apron",
        "waist apron", "skin tight", "ripped clothes", "clothes lift", "clothes pull",
        "lifting own clothes", "lifting skirt", "skirt up", "official alternate costume",
        "official alternate outfit", "jabot", "black sailor collar", "towel",
    ],
    "uniforms": ["winter uniform", "sukumizu"],
    "legwearFootwear": [
        "black thighhighs", "white thighhighs", "striped thighhighs", "black pantyhose",
        "white pantyhose", "white socks", "black socks", "black shoes",
        "black boots", "brown boots", "white boots",
    ],
    "headwearMask": [
        "hood", "hood up", "ribbon hair ornament", "hairbows", "flower hair ornament",
        "barrette", "black hairband", "white hairband",
    ],
    "accessories": [
        "jewelry", "bag", "red bow", "black bow", "blue bow", "white bow", "pink bow",
        "yellow bow", "purple bow", "green bow", "red ribbon", "black ribbon",
        "blue ribbon", "white ribbon", "pink ribbon", "black belt",
    ],
    "swimsuitFashion": ["highleg", "highleg leotard", "black leotard", "blue bikini", "black bikini", "white bikini"],
    "posture": ["lying on back", "lying on side", "lying on stomach"],
    "actions": ["hand up", "hands up", "hand holding", "holding another's hand", "holding drinking glass", "wind"],
    "framingAndCamera": ["from side", "white border", "focus blur", "bokeh", "depth of field", "macro", "meme", "parody"],
    "patternsPrints": ["striped clothes", "plaid clothes", "vertical-striped clothes"],
    "locations": ["indoors", "sky", "blue sky", "night sky", "cloud", "cloudy sky"],
    "natureElements": ["white flower", "red flower", "sparkle", "light particles", "feathers"],
    "food": ["food"],
    "weaponsArmor": ["weapon", "armor", "shoulder armor", "staff"],
    "techVehicles": ["pillow", "book", "chair", "bed", "bed sheet", "couch", "table", "box", "stuffed toy", "plush"],
    "creatures": ["furry", "furry female", "furry male", "pokemon (creature)", "digimon (creature)", "gen 1 pokemon", "gen 3 pokemon"],
    "nudity": [
        "underwear", "white panties", "black panties", "pink panties", "black bra",
        "female pubic hair", "male pubic hair", "nude anthro", "fully nude", "1futa",
    ],
    "breastsAssPussy": ["covered erect nipples", "butt hole"],
    "sexActs": ["hetero", "blowjob", "aftersex"],
    "bdsmSexObjects": ["bound"],
}

# Ordered 11-object schema: (obj_key, obj_label, is_nsfw, [(attr_key, attr_label, wiki_group_names), ...])
CATALOG_LAYOUT: list[tuple[str, str, bool, list[tuple[str, str, list[str]]]]] = [
    ("qualityMeta", "Quality & Meta", False, [
        ("qualityScore", "Quality & Score", []),
        ("negativeQuality", "Negative / Errors", []),
        ("eraYears", "Era & Years", ["Tag group:Year tags"]),
        ("censorship", "Censorship", ["Tag group:Censorship"]),
        ("textAndSymbols", "Text & Symbols", ["Tag group:Text", "Tag group:Symbols"]),
    ]),
    ("subjectCount", "Subject & Count", False, [
        ("characterCount", "Character Count", ["Tag group:Character count"]),
        ("focus", "Focus", ["Tag group:Focus tags"]),
        ("groupsAndRoles", "Groups & Roles", [
            "Tag group:Groups", "Tag group:Family relationships", "Tag group:Jobs",
            "Tag group:Gender Nonconformity", "Tag group:Transgender",
        ]),
    ]),
    ("hair", "Hair", False, [
        ("hairStyles", "Hair Styles & Length", ["Tag group:Hair styles"]),
        ("hairColor", "Hair Color", ["Tag group:Hair color"]),
        ("hairActions", "Hair Actions & Details", ["Tag group:Hair"]),
    ]),
    ("faceEyes", "Face & Eyes", False, [
        ("eyes", "Eyes & Gaze", ["Tag group:Eyes tags"]),
        ("expressionsAndMouth", "Expressions & Mouth", ["Tag group:Face tags", "Eyebrows", "Nose"]),
        ("makeup", "Makeup", ["Tag group:Makeup"]),
    ]),
    ("bodyAnatomy", "Body & Anatomy", False, [
        ("bodyParts", "Body Parts & Build", ["Tag group:Body parts", "Tag group:Shoulders", "Tag group:Skin color"]),
        ("handsGestures", "Hands & Gestures", ["Tag group:Hands", "Tag group:Gestures"]),
        ("feet", "Feet", ["Tag group:Feet"]),
        ("wingsEarsTail", "Wings, Ears & Features", ["Tag group:Wings", "Tag group:Ears tags"]),
        ("injury", "Injury", ["Injury"]),
    ]),
    ("attire", "Attire & Accessories", False, [
        ("clothingMain", "Clothing & Outfits", ["Tag group:Attire"]),
        ("uniforms", "Uniforms & Costumes", ["List of uniforms"]),
        ("sleeves", "Sleeves", ["Tag group:Sleeves"]),
        ("legwearFootwear", "Legwear & Footwear", ["Tag group:Legwear"]),
        ("headwearMask", "Headwear & Masks", ["Tag group:Headwear", "Mask"]),
        ("eyewear", "Eyewear", ["Tag group:Eyewear"]),
        ("handwear", "Handwear", ["Tag group:Handwear"]),
        ("neckwear", "Neck & Neckwear", ["Tag group:Neck and neckwear"]),
        ("accessories", "Accessories & Jewelry", ["Tag group:Accessories"]),
        ("swimsuitFashion", "Swimsuits & Fashion", ["Swimsuit", "Tag group:Fashion style", "Tag group:Covering"]),
    ]),
    ("poseActions", "Pose & Actions", False, [
        ("posture", "Posture", ["Tag group:Posture", "Tag group:On (object)"]),
        ("actions", "Actions & Verbs", ["Tag group:Verbs and Gerunds"]),
        ("holding", "Holding", ["Tag group:Holding tags"]),
    ]),
    ("compositionStyle", "Composition & Style", False, [
        ("framingAndCamera", "Composition & Camera", ["Tag group:Image composition"]),
        ("artisticLicense", "Artistic License", ["Tag group:Artistic license"]),
        ("visualAesthetic", "Aesthetic & Style", ["Tag group:Visual aesthetic", "List of style parodies"]),
    ]),
    ("lightingColor", "Lighting, Color & Effects", False, [
        ("lighting", "Lighting & Time", ["Tag group:Lighting"]),
        ("backgrounds", "Backgrounds", ["Tag group:Backgrounds"]),
        ("colors", "Colors & Coloring", ["Tag group:Colors"]),
        ("patternsPrints", "Prints & Patterns", ["Tag group:Prints", "Tag group:Patterns"]),
    ]),
    ("sceneObjects", "Scene, World & Objects", False, [
        ("locations", "Locations & Setting", ["Tag group:Locations"]),
        ("natureElements", "Plants, Water & Fire", ["Plant", "Tree", "Tag group:Flowers", "Tag group:Water", "Tag group:Fire"]),
        ("food", "Food & Drinks", ["Tag group:Food tags"]),
        ("weaponsArmor", "Weapons & Armor", ["List of weapons", "List of armor"]),
        ("techVehicles", "Objects, Tech & Vehicles", [
            "Tag group:Technology", "Computer", "List of ground vehicles",
            "List of airplanes", "List of ships", "Tag group:Audio tags",
            "Tag group:Cards", "Tag group:Doors and Gates",
        ]),
        ("creatures", "Creatures & Animals", [
            "List of animals", "Tag Group:Birds", "Tag group:Cats",
            "Tag group:Dogs", "Tag group:Legendary creatures",
        ]),
        ("gamesSports", "Games & Sports", [
            "Tag group:Video game", "List of game activities", "Tag group:Sports",
            "Tag group:Board games", "Tag group:Fighting games",
            "Tag group:Role-playing games", "Tag group:Visual novel games",
        ]),
        ("holidays", "Holidays & Events", ["Tag group:Holidays and celebrations"]),
    ]),
    ("nsfwSex", "NSFW & Sex", True, [
        ("nudity", "Nudity & Underwear", ["Tag group:Nudity"]),
        ("breastsAssPussy", "Breasts, Ass & Intimate", ["Tag group:Breasts tags", "Tag group:Ass", "Tag group:Pussy"]),
        ("sexualAttire", "Sexual Attire", ["Tag group:Sexual attire"]),
        ("sexActs", "Sex Acts", ["Tag group:Sex acts", "Tag group:Simulated sex acts"]),
        ("sexualPositions", "Sexual Positions", ["Tag group:Sexual positions"]),
        ("bdsmSexObjects", "BDSM & Sex Objects", ["Tag group:BDSM and torture", "Tag group:Sex objects"]),
    ]),
]


def normalize_tag_name(raw: str) -> str:
    text = raw.strip().lower()
    if not text:
        return ""
    if text in UNDERSCORE_EXCLUSIONS or re.match(r"^score_\d", text):
        return text
    return text.replace("_", " ")


def is_nsfw_tag(tag_name: str) -> bool:
    return bool(NSFW_PATTERNS.search(tag_name.lower()))


def load_tag_csv(path: Path) -> dict[str, tuple[int, int]]:
    stats: dict[str, tuple[int, int]] = {}
    if not path.is_file():
        return stats
    with path.open("r", encoding="utf-8", errors="ignore") as handle:
        for row in csv.reader(handle):
            if not row or row[0].strip().lower() == "tag":
                continue
            name = normalize_tag_name(row[0])
            if not name:
                continue
            cat = int(row[1]) if len(row) > 1 and row[1].strip().isdigit() else 0
            count = int(row[2]) if len(row) > 2 and row[2].strip().isdigit() else 0
            prev = stats.get(name)
            if prev is None or count > prev[1]:
                stats[name] = (cat, count)
    return stats


def parse_tag_groups_md(path: Path) -> dict[str, list[str]]:
    groups: dict[str, list[str]] = {}
    if not path.is_file():
        return groups
    current: str | None = None
    with path.open("r", encoding="utf-8") as handle:
        for line in handle:
            stripped = line.strip()
            if stripped.startswith("#"):
                level = len(stripped) - len(stripped.lstrip("#"))
                current = stripped[level:].strip()
                groups.setdefault(current, [])
            elif current is not None and stripped and not stripped.startswith(">"):
                for part in stripped.split(","):
                    name = normalize_tag_name(part)
                    if name:
                        groups[current].append(name)
    return {k: v for k, v in groups.items() if v}


def make_tag_key(tag_name: str, used: set[str]) -> str:
    key = tag_name
    if key not in used:
        used.add(key)
        return key
    idx = 2
    while f"{key}#{idx}" in used:
        idx += 1
    unique = f"{key}#{idx}"
    used.add(unique)
    return unique


def build_catalog(
    danbooru_md: Path = EXTENSIONS_ROOT / "danbooru_tag_groups.md",
    gelbooru_md: Path = EXTENSIONS_ROOT / "gelbooru_tag_groups.md",
    danbooru_csv: Path = TAGS_DIR / "danbooru_07_2026_asugonomi.csv",
    gelbooru_csv: Path = TAGS_DIR / "gelbooru_06_2026_DraconicDragon.csv",
    min_store_posts: int = 100,
) -> dict[str, Any]:
    db_stats = load_tag_csv(danbooru_csv)
    gb_stats = load_tag_csv(gelbooru_csv)
    db_groups = parse_tag_groups_md(danbooru_md)
    gb_groups = parse_tag_groups_md(gelbooru_md)

    def make_entry(
        tag: str,
        *,
        core: bool = False,
        default_cat: int = 0,
        allow_nsfw_tag: bool = True,
        force_nsfw: bool = False,
    ) -> dict[str, Any] | None:
        if tag in NOISE_TAGS:
            return None
        d_cat, d_cnt = db_stats.get(tag, (default_cat, 0))
        g_cat, g_cnt = gb_stats.get(tag, (default_cat, 0))
        cat = d_cat if d_cnt >= g_cnt else g_cat
        if d_cnt == 0 and g_cnt == 0:
            cat = default_cat
        if not core and max(d_cnt, g_cnt) < min_store_posts:
            return None
        tag_nsfw = force_nsfw or is_nsfw_tag(tag)
        if not allow_nsfw_tag and tag_nsfw:
            return None
        entry: dict[str, Any] = {"name": tag, "c": cat, "d": d_cnt, "g": g_cnt}
        if core:
            entry["core"] = True
        if tag_nsfw:
            entry["nsfw"] = True
        return entry

    catalog: dict[str, Any] = {}

    for obj_key, obj_label, obj_nsfw, attrs in CATALOG_LAYOUT:
        obj_children: dict[str, Any] = {}
        for attr_key, attr_label, wiki_names in attrs:
            entries: list[dict[str, Any]] = []
            seen: set[str] = set()

            if attr_key == "qualityScore":
                for tag, cat in CORE_QUALITY_TAGS:
                    if tag not in seen:
                        item = make_entry(tag, core=True, default_cat=cat, force_nsfw=tag in {"nsfw", "explicit"})
                        if item:
                            entries.append(item)
                            seen.add(tag)
            elif attr_key == "negativeQuality":
                for tag, cat in CORE_NEGATIVE_TAGS:
                    if tag not in seen:
                        item = make_entry(tag, core=True, default_cat=cat)
                        if item:
                            entries.append(item)
                            seen.add(tag)
            elif attr_key == "eraYears":
                for tag, cat in CORE_ERA_TAGS:
                    if tag not in seen:
                        item = make_entry(tag, core=True, default_cat=cat)
                        if item:
                            entries.append(item)
                            seen.add(tag)
                for tag in EXTRA_ERA_YEARS:
                    if tag not in seen:
                        item = make_entry(tag, core=False, default_cat=5)
                        if item:
                            entries.append(item)
                            seen.add(tag)

            # Collect tags from both Danbooru & Gelbooru wiki groups
            candidates: list[str] = []
            for wg in wiki_names:
                candidates.extend(db_groups.get(wg, []))
                candidates.extend(gb_groups.get(wg, []))
            candidates.extend(UMBRELLA_TAGS.get(attr_key, []))

            dynamic_entries: list[dict[str, Any]] = []
            for raw_tag in candidates:
                if raw_tag in seen:
                    continue
                seen.add(raw_tag)
                item = make_entry(
                    raw_tag,
                    core=False,
                    allow_nsfw_tag=True,
                    force_nsfw=obj_nsfw,
                )
                if item:
                    dynamic_entries.append(item)

            # Sort dynamic entries descending by max popularity across boorus
            dynamic_entries.sort(key=lambda e: (1 if e.get("core") else 0, max(e["d"], e["g"]), e["d"]), reverse=True)
            entries.extend(dynamic_entries)

            if entries:
                used_keys: set[str] = set()
                attr_node: dict[str, Any] = {
                    "name": attr_label,
                    "children": {make_tag_key(item["name"], used_keys): item for item in entries},
                }
                if obj_nsfw:
                    attr_node["nsfw"] = True
                obj_children[attr_key] = attr_node

        if obj_children:
            obj_node: dict[str, Any] = {"name": obj_label, "children": obj_children}
            if obj_nsfw:
                obj_node["nsfw"] = True
            catalog[obj_key] = obj_node

    return catalog


def main() -> None:
    catalog = build_catalog()
    OUTPUT_FILE.parent.mkdir(parents=True, exist_ok=True)
    serialized = json.dumps(catalog, ensure_ascii=False, separators=(",", ":"))
    OUTPUT_FILE.write_text(serialized, encoding="utf-8")

    obj_cnt = len(catalog)
    attr_cnt = sum(len(o["children"]) for o in catalog.values())
    tag_cnt = sum(len(a["children"]) for o in catalog.values() for a in o["children"].values())
    print(f"Wrote {OUTPUT_FILE}: {len(serialized):,} bytes | objects={obj_cnt}, attrs={attr_cnt}, tags={tag_cnt}")


if __name__ == "__main__":
    main()
