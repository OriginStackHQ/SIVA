import base64
import io

from pipecat.frames.frames import (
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


class ScreenInjector(FrameProcessor):
    """Adds the current screen to the newest user message.

    It works on a copy, so old screenshots never pile up in the history.
    """

    def __init__(self, state: dict):
        super().__init__()
        self._state = state  # {"screen": bool}

    async def process_frame(self, frame, direction: FrameDirection):
        await super().process_frame(frame, direction)
        if isinstance(frame, LLMContextFrame) and self._state["screen"]:
            messages = list(frame.context.get_messages())
            if messages and messages[-1].get("role") == "user":
                try:
                    image = grab_screen_jpeg()
                    messages[-1] = {
                        "role": "user",
                        "content": [
                            {"type": "text", "text": messages[-1]["content"]},
                            {"type": "image_url",
                             "image_url": {"url": f"data:image/jpeg;base64,{image}"}},
                        ],
                    }
                    frame = LLMContextFrame(context=LLMContext(messages=messages))
                except Exception as e:  # no permission, no display, ...
                    await self.push_error(f"Screenshot failed: {e}")
        await self.push_frame(frame, direction)


class SilentFilter(FrameProcessor):
    """Drops a reply that starts with [SILENT], even when it arrives in pieces."""

    def __init__(self):
        super().__init__()
        self._reset()

    def _reset(self):
        self._held = ""
        self._decided = False
        self._drop = False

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
            if not self._decided and start and start != SILENT:
                await self.push_frame(LLMTextFrame(self._held), direction)
            self._reset()
        await self.push_frame(frame, direction)


class VoiceLanguage(FrameProcessor):
    """Switches the TTS voice when the detected user language changes."""

    def __init__(self, tts, initial_voice: str, voice_for):
        super().__init__()
        self._tts = tts
        self._voice = initial_voice
        self._voice_for = voice_for

    async def process_frame(self, frame, direction: FrameDirection):
        await super().process_frame(frame, direction)
        if isinstance(frame, TranscriptionFrame) and frame.language is not None:
            voice = self._voice_for(frame.language)
            if voice and voice != self._voice:
                self._voice = voice
                await self._tts.queue_frame(
                    TTSUpdateSettingsFrame(delta=self._tts.Settings(voice=voice))
                )
        await self.push_frame(frame, direction)
