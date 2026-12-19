# Dynamic Prompts integration bundled inside Lobe Theme Neo.

from __future__ import annotations

import importlib
import logging

_DYNAMIC_PROMPTS_DEPS = {"dynamicprompts", "send2trash"}
_logger = logging.getLogger(__name__)


def _missing_dp_package(exc: ModuleNotFoundError) -> str | None:
    root = (exc.name or "").split(".")[0]
    return root if root in _DYNAMIC_PROMPTS_DEPS else None


try:
    from scripts.lib.dynamic_prompts.dynamic_prompting import Script

    __all__ = ["Script"]
except ModuleNotFoundError as exc:
    if _missing_dp_package(exc) is None:
        raise

    try:
        from scripts.lib.dynamic_prompts.version_tools import install_requirements

        install_requirements()
    except Exception as install_exc:
        _logger.warning(
            "[Lobe Theme] Could not auto-install Dynamic Prompts dependencies: %s",
            install_exc,
        )

    importlib.invalidate_caches()

    try:
        from scripts.lib.dynamic_prompts.dynamic_prompting import Script

        __all__ = ["Script"]
    except ModuleNotFoundError as retry_exc:
        missing = _missing_dp_package(retry_exc)
        if missing is None:
            raise
        _logger.warning(
            "[Lobe Theme] Bundled Dynamic Prompts is disabled because '%s' is not "
            "installed. Restart Forge Neo without --skip-install or run: "
            'pip install "dynamicprompts>=0.30.0" "send2trash>=1.8.2"',
            missing,
        )
        __all__ = []
