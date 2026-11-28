"""Minimal `decky` stub for testing main.py outside Decky Loader."""
import logging
import os
import tempfile

logging.basicConfig(level=logging.DEBUG)
logger = logging.getLogger("decky")

USER = os.environ.get("USER", "test")
HOME = os.path.expanduser("~")
DECKY_USER = USER
DECKY_USER_HOME = HOME
DECKY_HOME = os.path.join(tempfile.gettempdir(), "oniondeck-test-home")
DECKY_PLUGIN_NAME = "OnionDeck"
DECKY_PLUGIN_VERSION = "1.3.1"
DECKY_PLUGIN_AUTHOR = "test"
_rt = os.path.join(tempfile.gettempdir(), "oniondeck-test-runtime")
_st = os.path.join(tempfile.gettempdir(), "oniondeck-test-settings")
_logd = os.path.join(tempfile.gettempdir(), "oniondeck-test-logs")
for _d in (_rt, _st, _logd, DECKY_HOME):
    os.makedirs(_d, exist_ok=True)
DECKY_PLUGIN_RUNTIME_DIR = _rt
DECKY_PLUGIN_SETTINGS_DIR = _st
DECKY_PLUGIN_LOG_DIR = _logd
DECKY_PLUGIN_DIR = os.path.dirname(os.path.abspath(__file__))
DECKY_PLUGIN_LOG = os.path.join(_logd, "plugin.log")

_events = []

async def emit(event, *args):
    _events.append((event, args))
