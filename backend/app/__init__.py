"""Consumer Booking Behavior Prediction Backend Application."""

import sys
import types
from pathlib import Path

# When deployed with root="backend" (e.g., Vercel Services), Python imports this package as `app`.
# Alias `backend` -> `app` so `backend.app.*` imports and joblib artifacts resolve cleanly.
if "backend" not in sys.modules:
    _backend_pkg = types.ModuleType("backend")
    _backend_pkg.__path__ = [str(Path(__file__).resolve().parents[1])]
    _backend_pkg.app = sys.modules[__name__]
    sys.modules["backend"] = _backend_pkg
    sys.modules["backend.app"] = sys.modules[__name__]
