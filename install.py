"""Dependency installer for Lobe Theme Neo.

Executed automatically by Forge / A1111 during startup via
``run_extensions_installers`` before extension scripts are loaded.
"""

from __future__ import annotations

import importlib.metadata
import importlib.util
import subprocess
import sys

try:
    from packaging.requirements import Requirement
except ImportError:
    from pip._vendor.packaging.requirements import Requirement  # type: ignore[no-redef]

REQUIRED_PACKAGES: tuple[str, ...] = (
    "dynamicprompts>=0.30.0",
    "send2trash>=1.8.2",
)

OPTIONAL_PACKAGES: tuple[tuple[str, str], ...] = (
    ("pynvml", "nvidia-ml-py"),
)


def _is_requirement_met(spec: str) -> bool:
    """Return True if the installed distribution satisfies the PEP 508 spec."""
    req = Requirement(spec)
    try:
        installed_version = importlib.metadata.version(req.name)
    except (importlib.metadata.PackageNotFoundError, ImportError):
        return False
    return bool(installed_version and req.specifier.contains(installed_version))


def _is_optional_installed(import_name: str, dist_name: str) -> bool:
    """Return True if an optional dependency is importable or registered."""
    try:
        if importlib.util.find_spec(import_name) is not None:
            return True
    except (ModuleNotFoundError, ValueError):
        pass
    try:
        importlib.metadata.version(dist_name)
        return True
    except (importlib.metadata.PackageNotFoundError, ImportError):
        return False


def _skip_install_enabled() -> bool:
    """Return True when the host WebUI was launched with --skip-install."""
    try:
        import launch
    except ImportError:
        return False
    return bool(getattr(getattr(launch, "args", None), "skip_install", False))


def _pip_install(spec: str, desc: str) -> None:
    """Install a package spec via host launch.run_pip or python -m pip."""
    try:
        import launch
    except ImportError:
        launch = None

    run_pip = getattr(launch, "run_pip", None) if launch is not None else None
    if callable(run_pip):
        # Double-quote spec because launch.run executes with shell=True, where
        # an unquoted '>' in '>=...' would be parsed as shell redirection.
        run_pip(f'install "{spec}"', desc)
        return

    subprocess.check_call(
        [sys.executable, "-m", "pip", "install", "--prefer-binary", spec],
    )


def ensure_dependencies() -> None:
    """Ensure required and optional Python dependencies for Lobe Theme Neo."""
    if _skip_install_enabled():
        return

    for spec in REQUIRED_PACKAGES:
        if not _is_requirement_met(spec):
            _pip_install(spec, f"{spec} for Lobe Theme Neo")

    for import_name, dist_name in OPTIONAL_PACKAGES:
        if not _is_optional_installed(import_name, dist_name):
            try:
                _pip_install(
                    dist_name,
                    f"{dist_name} (optional for Lobe Theme Neo system monitor)",
                )
            except Exception as exc:
                print(
                    f"[Lobe Theme] Warning: failed to install optional package "
                    f"{dist_name}: {exc}",
                )


if __name__ == "__main__":
    ensure_dependencies()
