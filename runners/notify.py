import logging

_log = logging.getLogger(__name__)


def notify_toast(severity: str, summary: str, detail: str = "", life_ms: int = 8000,
                 key: str | None = None, params: dict | None = None) -> None:
    try:
        from server import PromptServer
        PromptServer.instance.send_sync("comfytv-toast", {
            "severity": severity,
            "summary":  summary,
            "detail":   detail,
            "life":     life_ms,
            "key":      key,
            "params":   params or {},
        })
    except Exception as e:
        _log.debug("[ComfyTV] toast emit failed: %s", e)
