"""실제 ai_gitgen CLI 를 실행하면서 단계별 상태를 기록한다.

도구 코드는 고치지 않는다. 단계 함수(수집, 정제, 프롬프트, 전송, 검증, 후처리)를 감싸 입력과 결과만 남긴다.
화면에 나오는 로그, diff, 요청, 검증 결과는 모두 이 기록에서 나온다.
"""

from __future__ import annotations

import contextlib
import os
import sys
import tempfile
from collections.abc import Callable
from dataclasses import dataclass, field
from pathlib import Path
from unittest import mock

DEMO = Path(__file__).resolve().parent
sys.path[:0] = [str(DEMO.parent), str(DEMO)]

import demo_repo  # noqa: E402
from ai_gitgen import cli, commands, config, prompts, providers, sanitizer  # noqa: E402
from scenarios import KEY_MISSING, KEY_WRONG, Command  # noqa: E402

API_URL = "https://copa.codyssey.kr"
API_MODEL = "claude-sonnet-4"
Sender = Callable[[providers.PreparedRequest, float], tuple[int, dict]]
# 로그 한 줄이 어느 단계의 것인지 정한다. 나머지는 그 줄이 나온 시점의 단계에 붙는다
LOG_STAGE = (("[INFO] 현재 브랜치", "collect"), ("[INFO] 기준 브랜치", "collect"), ("[INFO] Git ", "collect"),
             ("[INFO] AI API 요청", "request"), ("[INFO] AI API 호출 횟수", "out"), ("[INFO] 제목", "out"),
             ("[INFO] 변경 사항이 없습니다", "out"), ("[DONE]", "out"), ("[ERROR]", "out"))


@dataclass
class Trace:
    """명령 하나의 기록. steps 의 순서가 재생 순서다."""

    steps: list[dict] = field(default_factory=list)
    pending: list[str] = field(default_factory=list)  # 아직 단계가 정해지지 않은 로그 줄
    stdout: list[str] = field(default_factory=list)

    def step(self, op: str, **data: object) -> None:
        self.steps.append({"op": op, "log": [], **data})
        if op == "request":
            self.steps[-1]["log"], self.pending = self.pending, []

    def log(self, text: str) -> None:
        line = text.rstrip("\n")
        stage = next((name for prefix, name in LOG_STAGE if line.startswith(prefix)), "")
        if stage == "request":
            self.pending.append(line)
        elif stage == "collect":
            next(s for s in self.steps if s["op"] == "collect")["log"].append(line)
        else:
            if stage == "out" and (not self.steps or self.steps[-1]["op"] != "out"):
                self.step("out")
            self.steps[-1]["log"].append(line)


class _Stream:
    encoding = "utf-8"

    def __init__(self, sink: Callable[[str], None]) -> None:
        self._sink = sink

    def write(self, text: str) -> int:
        self._sink(text)
        return len(text)

    def flush(self) -> None:
        """기록만 하므로 비울 버퍼가 없다."""


def replay(command: Command) -> Sender:
    """시나리오에 적은 응답을 순서대로 돌려주는 전송 함수"""
    queue = iter(command.replies)

    def send(request: providers.PreparedRequest, timeout: float) -> tuple[int, dict]:  # noqa: ARG001
        reply = next(queue)
        return reply.status, reply.payload()

    return send


def _masked_values(before: str) -> list[list[str]]:
    """마스킹 규칙에 걸린 (규칙 이름, 원래 값) 목록"""
    found, text = [], before
    for name, pattern in sanitizer.MASK_RULES:
        found += [[name, m.group(3) if name == "GENERIC_SECRET" else m.group(0)] for m in pattern.finditer(text)]
        text, _ = sanitizer.mask_secrets(text, ((name, pattern),))
    return found


def _hooks(trace: Trace, send: Sender) -> dict[str, tuple[object, str, Callable]]:
    """(대상 모듈, 이름, 감싼 함수). 원래 함수를 그대로 부르고 결과만 기록한다."""
    resolve, collect, clean, choose = config.resolve_api_key, commands.collect_changes, commands.sanitize, commands._validators_for
    builders = {n: getattr(prompts, n) for n in ("build_commit_prompt", "build_pr_prompt", "build_regeneration_prompt")}

    def on_key(provider):
        trace.step("key", ok=False)
        credential = resolve(provider)
        trace.steps[-1]["ok"] = True
        return credential

    def on_collect(*args, **kwargs):
        changes = collect(*args, **kwargs)
        trace.step("collect", branch=changes.branch, base=changes.base_branch, subjects=list(changes.commit_subjects),
                   files=[[f.status, f.path] for f in changes.files], lines=changes.line_count)
        return changes

    def on_clean(diff_text, **kwargs):
        result = clean(diff_text, **kwargs)
        chunks = sanitizer.split_diff(diff_text)
        kept = [c for c in chunks if c.path not in result.omitted_files]
        hits = [v for c in (kept if result.safe_mode else chunks) for v in _masked_values(c.text)]
        trace.step("safe", on=result.safe_mode, before=diff_text, after=result.text, masked=result.masked_count,
                   omitted=list(result.omitted_files), hits=hits)
        return result

    def on_prompt(name):
        def build(*args, **kwargs):
            prompt = builders[name](*args, **kwargs)
            trace.step("again" if name == "build_regeneration_prompt" else "prompt", system=prompt.system, user=prompt.user,
                       problems=list(args[2]) if name == "build_regeneration_prompt" else [])
            return prompt
        return build

    def client_provider():
        return providers.PROVIDERS[config.default_provider()]

    def on_send(request, timeout):
        body = {k: v for k, v in request.body.items() if k != "messages"}
        trace.step("request", url=request.url, body=body, chars=[len(m["content"]) for m in request.body["messages"]])
        status, payload = send(request, timeout)
        parsed = client_provider().parse(payload)
        trace.step("response", status=status, text=parsed.text, stop=parsed.stop_reason,
                   tokens=[parsed.input_tokens, parsed.output_tokens], error=str(payload.get("error", {}).get("message", "")))
        return status, payload

    def on_choose(kind, team):
        parse, validate, polish = choose(kind, team)

        def on_validate(draft):
            report = validate(draft)
            trace.step("validate", kind=kind, title=draft.title, body=draft.body, ok=report.is_valid,
                       problems=list(report.problems), regenerate=report.needs_regeneration)
            return report

        def on_polish(draft):
            final = polish(draft)
            if final.title != draft.title or final.body.strip() != draft.body.strip():
                trace.step("polish", before=[draft.title, draft.body], after=[final.title, final.body])
            return final

        return parse, on_validate, on_polish

    hooks = {"key": (config, "resolve_api_key", on_key), "collect": (commands, "collect_changes", on_collect), "clean": (commands, "sanitize", on_clean),
             "send": (providers, "send_request", on_send), "choose": (commands, "_validators_for", on_choose)}
    return hooks | {name: (prompts, name, on_prompt(name)) for name in builders}


def _environment(command: Command, home: str) -> dict[str, str]:
    keep = {k: v for k, v in os.environ.items() if not k.startswith(("AI_", "ANTHROPIC_", "OPENAI_", "GEMINI_", "GIT_"))}
    keys = {} if command.key == KEY_MISSING else {config.API_KEY_ENV: "wrong" if command.key == KEY_WRONG else "demo-key"}
    proxy = {} if command.is_direct else {config.URL_ENV: API_URL, config.MODEL_ENV: API_MODEL}
    return {**keep, **demo_repo.GIT_ENV, **keys, **proxy, config.HOME_ENV: home}


def run(command: Command) -> dict:
    """명령 하나를 실행하고 {line, exit, out, steps, calls} 를 돌려준다."""
    trace, before = Trace(), os.getcwd()
    with tempfile.TemporaryDirectory() as folder, contextlib.ExitStack() as stack:
        root = Path(folder).resolve() / "budget-app"
        root.mkdir()
        demo_repo.create(root, command.state)
        stack.callback(os.chdir, before)
        os.chdir(root)
        stack.enter_context(mock.patch.dict(os.environ, _environment(command, folder), clear=True))
        for owner, name, hook in _hooks(trace, replay(command)).values():
            stack.enter_context(mock.patch.object(owner, name, hook))
        stack.enter_context(contextlib.redirect_stderr(_Stream(trace.log)))
        stack.enter_context(contextlib.redirect_stdout(_Stream(trace.stdout.append)))
        code = cli.main(list(command.args))
    if trace.steps[-1]["op"] != "out":
        trace.step("out")
    failed = next((line for step in trace.steps for line in step["log"] if "예상하지 못한 오류" in line), "")
    if failed:
        raise RuntimeError(f"{command.id}: {failed}")
    return {"id": command.id, "line": command.line, "label": command.label, "exit": code, "out": "".join(trace.stdout),
            "brief": command.brief, "sources": [reply.source for reply in command.replies], "steps": trace.steps,
            "calls": sum(step["op"] == "request" for step in trace.steps)}
