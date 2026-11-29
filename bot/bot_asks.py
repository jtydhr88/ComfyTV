import asyncio
import uuid
from typing import Optional

ASK_TIMEOUT_S = 540.0
RUN_APPROVAL_WAIT_S = 45.0
RUN_APPROVAL_KIND = "run_approval"
# A tool call that may wait for an answer (ask_user, or a tool behind a run approval) is given this long by the
# providers that time tool calls themselves; it stays under the turn's idle timeout.
ANSWER_TOOL_TIMEOUT_S = 560.0

_long_approvals = False


def wait_for_approvals_like_asks(on: bool = True) -> None:
    """Opt in: a run approval waits as long as a question (ASK_TIMEOUT_S) instead of RUN_APPROVAL_WAIT_S."""
    global _long_approvals
    _long_approvals = on


def run_approval_wait_s() -> float:
    """How long a run approval waits for the user before it expires."""
    return ASK_TIMEOUT_S if _long_approvals else RUN_APPROVAL_WAIT_S


def tool_call_timeout_s(name: str, default: float) -> float:
    """How long a provider waits for one tool call: long enough for an answer when the tool may wait for one."""
    return ANSWER_TOOL_TIMEOUT_S if name == "ask_user" or _long_approvals else default

_MAX_OPTIONS = 12
MAX_QUESTIONS = 8


class PendingAsk:
    def __init__(self, chat_id: str, message_id: str, spec: dict) -> None:
        self.id = uuid.uuid4().hex
        self.chat_id = chat_id
        self.message_id = message_id
        self.spec = spec
        self.abandoned = False
        self.future: asyncio.Future = asyncio.get_running_loop().create_future()


PENDING: dict[str, PendingAsk] = {}
ANSWERED_RUN_APPROVALS: dict[tuple[str, str], dict] = {}


def _options(raw_options, where: str) -> list[dict]:
    options = []
    seen_ids: set[str] = set()
    for i, raw in enumerate(raw_options):
        if not isinstance(raw, dict):
            raise ValueError(f"{where}options[{i}] must be an object")
        oid = str(raw.get("id") or "").strip()
        label = str(raw.get("label") or "").strip()
        if not oid or not label:
            raise ValueError(f"{where}options[{i}] needs id and label")
        if oid in seen_ids:
            raise ValueError(f"{where}duplicate option id {oid!r}")
        seen_ids.add(oid)
        option = {"id": oid, "label": label}
        if raw.get("description"):
            option["description"] = str(raw["description"])
        options.append(option)
    return options


def _question(raw: dict, where: str) -> dict:
    prompt = str(raw.get("prompt") or "").strip()
    if not prompt:
        raise ValueError(f"{where}prompt is required")
    raw_options = raw.get("options") or []
    if not isinstance(raw_options, list) or len(raw_options) > _MAX_OPTIONS:
        raise ValueError(f"{where}options must be a list of at most {_MAX_OPTIONS} items")
    options = _options(raw_options, where)
    allow_other = bool(raw.get("allow_other"))
    if not options and not allow_other:
        raise ValueError(f"{where}needs options or allow_other")
    max_selections = int(raw.get("max_selections") or 1)
    if not 1 <= max_selections <= max(len(options), 1):
        raise ValueError(f"{where}max_selections out of range")
    return {"prompt": prompt, "options": options, "max_selections": max_selections, "allow_other": allow_other}


def _validate_form(args: dict) -> dict:
    if "questions" not in args:
        spec = _question(args, "")
        min_selections = int(args.get("min_selections", 1 if spec["options"] else 0))
        if not 0 <= min_selections <= spec["max_selections"]:
            raise ValueError("min/max_selections out of range")
        return {**spec, "min_selections": min_selections}
    raw = args["questions"]
    if not isinstance(raw, list) or not 1 <= len(raw) <= MAX_QUESTIONS:
        raise ValueError(f"questions must be a list of 1..{MAX_QUESTIONS} items")
    questions = []
    for i, item in enumerate(raw):
        if not isinstance(item, dict):
            raise ValueError(f"questions[{i}] must be an object")
        qid = str(item.get("id") or "").strip() or f"q{i + 1}"
        questions.append({"id": qid, **_question(item, f"questions[{i}]."), "required": bool(item.get("required"))})
    if len({q["id"] for q in questions}) < len(questions):
        raise ValueError("duplicate question ids")
    return {"prompt": str(args.get("prompt") or "").strip(), "questions": questions}


def validate_spec(args: dict, *, multi: bool = False) -> dict:
    if multi:
        return _validate_form(args)
    prompt = str(args.get("prompt") or "").strip()
    if not prompt:
        raise ValueError("prompt is required")
    raw_options = args.get("options")
    if not isinstance(raw_options, list) or not (2 <= len(raw_options) <= _MAX_OPTIONS):
        raise ValueError(f"options must be a list of 2..{_MAX_OPTIONS} items")
    options = _options(raw_options, "")
    min_selections = int(args.get("min_selections") or 1)
    max_selections = int(args.get("max_selections") or 1)
    if not (0 <= min_selections <= max_selections <= len(options)):
        raise ValueError("min/max_selections out of range")
    return {
        "prompt": prompt,
        "options": options,
        "min_selections": min_selections,
        "max_selections": max_selections,
        "allow_other": bool(args.get("allow_other")),
    }


def is_run_approval(spec: dict) -> bool:
    return (spec or {}).get("kind") == RUN_APPROVAL_KIND


def create_ask(chat_id: str, message_id: str, spec: dict) -> PendingAsk:
    if is_run_approval(spec):
        for stale in [a for a in PENDING.values()
                      if a.chat_id == chat_id and is_run_approval(a.spec)]:
            resolve_ask(stale.id, "cancelled")
    ask = PendingAsk(chat_id, message_id, spec)
    PENDING[ask.id] = ask
    return ask


def take_run_approval_answer(chat_id: str, prompt: str) -> Optional[dict]:
    return ANSWERED_RUN_APPROVALS.pop((chat_id, prompt), None)


def abandon_ask(ask_id: str) -> None:
    ask = PENDING.get(ask_id)
    if ask is not None:
        ask.abandoned = True


def resolve_ask(ask_id: str, status: str,
                selected: Optional[list[str]] = None,
                other_text: Optional[str] = None,
                answers: Optional[dict] = None) -> Optional[PendingAsk]:
    ask = PENDING.pop(ask_id, None)
    if ask is None:
        return None
    outcome = {"status": status}
    if selected is not None:
        outcome["selected"] = selected
    if other_text:
        outcome["other_text"] = other_text
    if answers is not None:
        outcome["answers"] = answers
    nobody_waiting = ask.future.done() or ask.abandoned
    if nobody_waiting and status == "answered" and is_run_approval(ask.spec):
        ANSWERED_RUN_APPROVALS[(ask.chat_id, str(ask.spec.get("prompt") or ""))] = outcome
    if not ask.future.done():
        ask.future.set_result(outcome)
    return ask


def cancel_chat_asks(chat_id: str, *, include_run_approvals: bool = False) -> list[PendingAsk]:
    stale = [a for a in PENDING.values()
             if a.chat_id == chat_id and (include_run_approvals or not is_run_approval(a.spec))]
    return [ask for a in stale
            if (ask := resolve_ask(a.id, "cancelled")) is not None]


def validate_answer(spec: dict, selected: list[str],
                    other_text: str) -> None:
    valid_ids = {o["id"] for o in spec["options"]}
    unknown = [s for s in selected if s not in valid_ids]
    if unknown:
        raise ValueError(f"unknown option ids: {unknown}")
    if len(selected) > spec["max_selections"]:
        raise ValueError(f"at most {spec['max_selections']} selections")
    if other_text and not spec["allow_other"]:
        raise ValueError("free-text answer is not allowed for this ask")
    if len(selected) < spec["min_selections"] and not (
            other_text and spec["allow_other"]):
        raise ValueError(f"at least {spec['min_selections']} selections")


def _choice(raw: dict, where: str) -> tuple[list[str], str]:
    selected = raw.get("selected") or []
    if not isinstance(selected, list):
        raise ValueError(f"{where}selected must be a list")
    return [str(s) for s in selected], str(raw.get("other_text") or "")


def _check(spec: dict, selected: list[str], other_text: str, minimum: int, where: str) -> None:
    valid_ids = {o["id"] for o in spec["options"]}
    unknown = [s for s in selected if s not in valid_ids]
    if unknown:
        raise ValueError(f"{where}unknown option ids: {unknown}")
    if len(selected) > spec["max_selections"]:
        raise ValueError(f"{where}at most {spec['max_selections']} selections")
    if other_text and not spec["allow_other"]:
        raise ValueError(f"{where}free-text answer is not allowed for this ask")
    if len(selected) < minimum and not other_text:
        raise ValueError(f"{where}at least {minimum} selections")


def parse_answer(spec: dict, body: dict) -> dict:
    if "questions" not in spec:
        selected, other_text = _choice(body, "")
        _check(spec, selected, other_text, spec["min_selections"], "")
        return {"selected": selected, "other_text": other_text}
    answers = body.get("answers")
    if not isinstance(answers, dict):
        raise ValueError("answers must be an object keyed by question id")
    out = {}
    for q in spec["questions"]:
        raw = answers.get(q["id"]) or {}
        if not isinstance(raw, dict):
            raise ValueError(f"{q['id']}: answer must be an object")
        selected, other_text = _choice(raw, f"{q['id']}: ")
        _check(q, selected, other_text, int(q["required"]), f"{q['id']}: ")
        out[q["id"]] = {"selected": selected, "other_text": other_text}
    return {"answers": out}
