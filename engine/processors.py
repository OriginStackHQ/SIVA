import base64
import io

from loguru import logger
from pipecat.frames.frames import (
    ErrorFrame,
    InputAudioRawFrame,
    InterimTranscriptionFrame,
    InterruptionFrame,
    LLMContextFrame,
    LLMFullResponseEndFrame,
    LLMFullResponseStartFrame,
    LLMTextFrame,
    TranscriptionFrame,
    TTSUpdateSettingsFrame,
)
from pipecat.processors.aggregators.llm_context import LLMContext
from pipecat.processors.frame_processor import FrameDirection, FrameProcessor

SILENT = "[SILENT]"
SCREEN = "[SCREEN]"


def grab_screen_jpeg(max_width: int = 1280) -> str:
    """Screenshot of the main monitor as base64 JPEG."""
    import mss
    from PIL import Image

    with mss.mss() as sct:
        shot = sct.grab(sct.monitors[1])
    img = Image.frombytes("RGB", shot.size, shot.rgb)
    img.thumbnail((max_width, max_width))
    buf = io.BytesIO()
    img.save(buf, "JPEG", quality=75)
    return base64.b64encode(buf.getvalue()).decode()


class ScreenOnDemand(FrameProcessor):
    """Shows the screen to the AI only when it asks for it with [SCREEN].

    The first reply is text-only. If it is exactly [SCREEN], it is not spoken:
    the newest user message gets a screenshot on a copy and the AI is asked
    again. The original history keeps no screenshots.
    """

    def __init__(self, context: LLMContext, state: dict):
        super().__init__()
        self._context = context
        self._state = state  # {"screen": bool}
        self._reset()

    def _reset(self):
        self._holding = False
        self._held = []
        self._text = ""
        self._decided = False
        self._drop = False
        self._retry = False

    async def _ask_again(self):
        messages = list(self._context.get_messages())
        if messages and messages[-1].get("role") == "user":
            try:
                if self._state["screen"]:
                    image = grab_screen_jpeg()
                    content = messages[-1].get("content")
                    if not isinstance(content, str):
                        content = ""
                    messages[-1] = {
                        "role": "user",
                        "content": [
                            {"type": "text", "text": content},
                            {"type": "image_url",
                             "image_url": {"url": f"data:image/jpeg;base64,{image}"}},
                        ],
                    }
                else:
                    messages.append({
                        "role": "system",
                        "content": "The user turned the screen off. Answer without seeing it.",
                    })
            except Exception as e:  # no permission, no display, ...
                await self.push_error(f"Screenshot failed: {e}")
                messages.append({
                    "role": "system",
                    "content": "The screenshot failed. Answer without seeing the screen.",
                })
        await self.push_frame(
            LLMContextFrame(context=LLMContext(messages=messages)),
            FrameDirection.UPSTREAM,
        )

    async def process_frame(self, frame, direction: FrameDirection):
        await super().process_frame(frame, direction)
        if direction == FrameDirection.UPSTREAM:
            await self.push_frame(frame, direction)
            return
        if isinstance(frame, InterruptionFrame):
            self._reset()
            await self.push_frame(frame, direction)
            return
        if isinstance(frame, LLMFullResponseStartFrame):
            self._holding = True
            self._held = [frame]
            self._text = ""
            self._decided = False
            self._drop = False
            return
        if not self._holding:
            await self.push_frame(frame, direction)
            return
        if isinstance(frame, LLMTextFrame):
            if self._decided:
                if not self._drop:
                    await self.push_frame(frame, direction)
                return
            self._held.append(frame)
            self._text += frame.text
            start = self._text.lstrip().upper()
            if start and SCREEN.startswith(start):
                return
            self._decided = True
            self._drop = start.startswith(SCREEN)
            if not self._drop:
                for held_frame in self._held:
                    await self.push_frame(held_frame, direction)
                self._held.clear()
            return
        if isinstance(frame, LLMFullResponseEndFrame):
            was_retry = self._retry
            if not self._decided:
                start = self._text.strip().upper()
                if start.startswith(SCREEN):
                    self._drop = True
                else:
                    for held_frame in self._held:
                        await self.push_frame(held_frame, direction)
                    await self.push_frame(frame, direction)
                    self._reset()
                    return
            if self._drop:
                self._reset()
                if not was_retry:
                    self._retry = True
                    await self._ask_again()
                return
            await self.push_frame(frame, direction)
            self._reset()
            return
        if self._decided and not self._drop:
            await self.push_frame(frame, direction)
        elif not self._decided:
            self._held.append(frame)


class MuteGate(FrameProcessor):
    """Drops microphone audio while the client is muted."""

    def __init__(self, state: dict):
        super().__init__()
        self._state = state

    async def process_frame(self, frame, direction: FrameDirection):
        await super().process_frame(frame, direction)
        if isinstance(frame, InputAudioRawFrame) and self._state.get("muted"):
            return
        await self.push_frame(frame, direction)


def _is_recoverable_stt_error(error: str) -> bool:
    text = (error or "").strip()
    return text.startswith("Gnani STT: ") or "no speech segment" in text.lower()


class STTErrorFilter(FrameProcessor):
    """Keeps recoverable STT stream errors from ending the session."""

    def __init__(self, stt):
        super().__init__()
        self._stt = stt

    async def process_frame(self, frame, direction: FrameDirection):
        await super().process_frame(frame, direction)
        if (
            direction == FrameDirection.UPSTREAM
            and isinstance(frame, ErrorFrame)
            and frame.processor is self._stt
            and _is_recoverable_stt_error(frame.error)
        ):
            logger.warning(f"Ignoring recoverable STT error: {frame.error}")
            return
        await self.push_frame(frame, direction)


class SilentFilter(FrameProcessor):
    """Drops a reply that starts with [SILENT], even when it arrives in pieces."""

    def __init__(self, rtvi=None):
        super().__init__()
        self._rtvi = rtvi
        self._reset()

    def _reset(self):
        self._held = ""
        self._decided = False
        self._drop = False

    async def _notify_idle(self):
        if self._rtvi:
            await self._rtvi.send_server_message({"type": "turn", "state": "idle"})

    async def process_frame(self, frame, direction: FrameDirection):
        await super().process_frame(frame, direction)
        if isinstance(frame, (LLMFullResponseStartFrame, InterruptionFrame)):
            self._reset()
        elif isinstance(frame, LLMTextFrame):
            if not self._decided:
                self._held += frame.text
                start = self._held.lstrip().upper()
                if SILENT.startswith(start):  # still could be the marker
                    return
                self._decided = True
                self._drop = start.startswith(SILENT)
                frame = LLMTextFrame(self._held)
            if self._drop:
                return
        elif isinstance(frame, LLMFullResponseEndFrame):
            # A short reply such as "[" that ended before we could decide.
            start = self._held.strip().upper()
            dropped = self._drop or (not self._decided and start == SILENT)
            if not self._decided and start and start != SILENT:
                await self.push_frame(LLMTextFrame(self._held), direction)
            self._reset()
            if dropped:
                logger.info("[SIVA] assistant reply suppressed ([SILENT])")
                await self._notify_idle()
        await self.push_frame(frame, direction)


def _language_code(language) -> str:
    return (getattr(language, "value", language) or "").strip().lower().replace("_", "-")


class TranscriptRelay(FrameProcessor):
    """Sends live user and assistant captions to the client after sanitizing."""

    def __init__(self, role: str, rtvi):
        super().__init__()
        self._role = role
        self._rtvi = rtvi
        self._text = ""
        self._active = False

    async def _send(self, text: str, final: bool, language: str = ""):
        data = {"type": "transcript", "role": self._role, "text": text, "final": final}
        if language:
            data["language"] = language
        if self._role == "assistant" and final:
            logger.info(f"[SIVA] assistant final: {text}")
        await self._rtvi.send_server_message(data)

    async def process_frame(self, frame, direction: FrameDirection):
        await super().process_frame(frame, direction)
        if direction == FrameDirection.DOWNSTREAM:
            if self._role == "user":
                if isinstance(frame, (InterimTranscriptionFrame, TranscriptionFrame)):
                    language = _language_code(frame.language)
                    await self._send(frame.text, isinstance(frame, TranscriptionFrame), language)
            elif isinstance(frame, LLMFullResponseStartFrame):
                self._text = ""
                self._active = True
                logger.info("[SIVA] assistant response started")
                await self._send("", False)
            elif isinstance(frame, LLMTextFrame) and self._active:
                self._text += frame.text
                await self._send(self._text, False)
            elif isinstance(frame, LLMFullResponseEndFrame) and self._active:
                self._active = False
                await self._send(self._text, True)
            elif isinstance(frame, InterruptionFrame):
                self._active = False
                self._text = ""
        await self.push_frame(frame, direction)


class VoiceLanguage(FrameProcessor):
    """Updates the TTS language when the detected user language changes."""

    def __init__(self, tts, initial: dict, update_for):
        super().__init__()
        self._tts = tts
        self._current = dict(initial)
        self._update_for = update_for

    async def process_frame(self, frame, direction: FrameDirection):
        await super().process_frame(frame, direction)
        if isinstance(frame, TranscriptionFrame) and frame.language is not None:
            update = self._update_for(frame.language)
            if update:
                changed = {k: v for k, v in update.items() if self._current.get(k) != v}
                if changed:
                    self._current.update(changed)
                    await self._tts.queue_frame(
                        TTSUpdateSettingsFrame(delta=self._tts.Settings(**changed))
                    )
        await self.push_frame(frame, direction)
