import json
import os
from pathlib import Path
from typing import Any

from scripts.lib.lobe_log import LobeLog

EXTENSION_FOLDER = Path(__file__).parent.parent.parent
PACKAGE_FILENAME = Path(EXTENSION_FOLDER, "data/prompt.json")
VALID_SOURCES = {"danbooru", "gelbooru", "both"}


LobeLog.debug(f"EXTENSION_FOLDER: {EXTENSION_FOLDER}")
LobeLog.debug(f"PACKAGE_FILENAME: {PACKAGE_FILENAME}")


class LobePrompt:
    def __init__(self):
        self.prompt_file = PACKAGE_FILENAME
        self.prompt: dict[str, Any] = {}
        self._mtime_ns: int | None = None
        self._cache: dict[tuple[Any, ...], str] = {}
        self.load_prompt()

    def load_prompt(self):
        if os.path.exists(self.prompt_file):
            LobeLog.debug("Loading prompt from prompt.json")
            stat = os.stat(self.prompt_file)
            with open(self.prompt_file, "r", encoding="utf-8") as f:
                self.prompt = json.load(f)
            self._mtime_ns = getattr(stat, "st_mtime_ns", int(stat.st_mtime * 1e9))
            self._cache.clear()
        else:
            LobeLog.debug("Prompt file not found")
            self.prompt = {"error": "Prompt file not found"}
            self._mtime_ns = None
            self._cache.clear()

    def reload_if_changed(self):
        if not os.path.exists(self.prompt_file):
            if self._mtime_ns is not None:
                self.load_prompt()
            return
        mtime_ns = getattr(os.stat(self.prompt_file), "st_mtime_ns", None)
        if mtime_ns != self._mtime_ns:
            self.load_prompt()

    def is_empty(self):
        return isinstance(self.prompt, dict) and "empty" in self.prompt and self.prompt["empty"]

    @staticmethod
    def _has_catalog_metadata(data: dict[str, Any]) -> bool:
        for obj_val in data.values():
            if not isinstance(obj_val, dict):
                continue
            children = obj_val.get("children")
            if not isinstance(children, dict):
                continue
            for attr_val in children.values():
                if not isinstance(attr_val, dict):
                    continue
                tags = attr_val.get("children")
                if not isinstance(tags, dict):
                    continue
                for tag_val in tags.values():
                    if isinstance(tag_val, dict) and ("d" in tag_val or "g" in tag_val):
                        return True
        return False

    def filter_prompt(
        self,
        source: str = "danbooru",
        min_posts: int = 10000,
        max_per_group: int = 150,
        nsfw: bool = True,
    ) -> dict[str, Any]:
        self.reload_if_changed()
        if not isinstance(self.prompt, dict) or "error" in self.prompt or self.is_empty():
            return self.prompt
        if not self._has_catalog_metadata(self.prompt):
            return self.prompt

        src = source if source in VALID_SOURCES else "danbooru"
        threshold = max(0, int(min_posts))
        limit = max(0, int(max_per_group))
        include_nsfw = bool(nsfw)

        filtered: dict[str, Any] = {}
        for obj_key, obj_val in self.prompt.items():
            if not isinstance(obj_val, dict):
                continue
            if not include_nsfw and obj_val.get("nsfw"):
                continue
            attrs = obj_val.get("children")
            if not isinstance(attrs, dict):
                continue

            next_attrs: dict[str, Any] = {}
            for attr_key, attr_val in attrs.items():
                if not isinstance(attr_val, dict):
                    continue
                if not include_nsfw and attr_val.get("nsfw"):
                    continue
                tags = attr_val.get("children")
                if not isinstance(tags, dict):
                    continue

                candidates: list[tuple[tuple[int, int, int], str, dict[str, Any]]] = []
                for idx, (tag_key, tag_val) in enumerate(tags.items()):
                    if not isinstance(tag_val, dict):
                        continue
                    if not include_nsfw and tag_val.get("nsfw"):
                        continue

                    d = int(tag_val.get("d", 0) or 0)
                    g = int(tag_val.get("g", 0) or 0)
                    is_core = bool(tag_val.get("core"))

                    if src == "danbooru":
                        count = d
                        in_source = d > 0 or is_core
                    elif src == "gelbooru":
                        count = g
                        in_source = g > 0 or is_core
                    else:
                        count = max(d, g)
                        in_source = d > 0 or g > 0 or is_core

                    if not in_source:
                        continue
                    if not is_core and count < threshold:
                        continue

                    out_tag: dict[str, Any] = {
                        "name": tag_val.get("name", tag_key),
                        "c": int(tag_val.get("c", 0) or 0),
                        "count": count,
                    }
                    if is_core:
                        out_tag["core"] = True
                    if tag_val.get("langName"):
                        out_tag["langName"] = tag_val["langName"]

                    sort_key = (0, idx, 0) if is_core else (1, -count, idx)
                    candidates.append((sort_key, tag_key, out_tag))

                if not candidates:
                    continue
                candidates.sort(key=lambda item: item[0])
                if limit > 0:
                    candidates = candidates[:limit]

                next_tags = {tag_key: out_tag for _, tag_key, out_tag in candidates}
                next_attr: dict[str, Any] = {
                    "name": attr_val.get("name", attr_key),
                    "children": next_tags,
                }
                if attr_val.get("langName"):
                    next_attr["langName"] = attr_val["langName"]
                next_attrs[attr_key] = next_attr

            if next_attrs:
                next_obj: dict[str, Any] = {
                    "name": obj_val.get("name", obj_key),
                    "children": next_attrs,
                }
                if obj_val.get("langName"):
                    next_obj["langName"] = obj_val["langName"]
                filtered[obj_key] = next_obj

        return filtered

    def filtered_json(
        self,
        source: str = "danbooru",
        min_posts: int = 10000,
        max_per_group: int = 150,
        nsfw: bool = True,
    ) -> str:
        self.reload_if_changed()
        src = source if source in VALID_SOURCES else "danbooru"
        threshold = max(0, int(min_posts))
        limit = max(0, int(max_per_group))
        include_nsfw = bool(nsfw)
        cache_key = (self._mtime_ns, src, threshold, limit, include_nsfw)
        cached = self._cache.get(cache_key)
        if cached is not None:
            return cached
        payload = json.dumps(
            self.filter_prompt(source=src, min_posts=threshold, max_per_group=limit, nsfw=include_nsfw),
            ensure_ascii=False,
        )
        if len(self._cache) >= 32:
            self._cache.clear()
        self._cache[cache_key] = payload
        return payload

    def json(self):
        self.reload_if_changed()
        return json.dumps(self.prompt, ensure_ascii=False)

    @staticmethod
    def default():
        # default prompt is handled from client side @see src/store/index.tsx
        return {"empty": True}
