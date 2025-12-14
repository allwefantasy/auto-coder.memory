"""
AutoCoder Memory - MemMachine API implementation with auto-coder RAG backend
"""

__version__ = "0.1.0"

from .main import create_app, app, run
from .config import Settings, get_settings

__all__ = [
    "create_app",
    "app",
    "run",
    "Settings",
    "get_settings",
    "__version__",
]
