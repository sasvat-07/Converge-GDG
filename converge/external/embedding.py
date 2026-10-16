"""
Text → 768-dim embedding, shared by resumes and projects.

The Google client is created lazily on first use, so importing this module never needs network
access or an API key. EMBEDDING_BACKEND=fake returns deterministic hash-based vectors, which keeps
tests and offline development independent of Google.
"""
import hashlib
import logging
import math

from django.conf import settings

logger = logging.getLogger(__name__)

EMBEDDING_DIM = 768

_client = None


def _google_client():
	global _client
	if _client is None:
		from google.genai import Client

		if not settings.GEMINI_API_KEY:
			raise RuntimeError("GEMINI_API_KEY is not configured")
		_client = Client(api_key=settings.GEMINI_API_KEY)
	return _client


def _fake_embedding(text: str) -> list:
	"""Deterministic unit vector from token hashes: similar texts share tokens, so share direction."""
	vector = [0.0] * EMBEDDING_DIM
	for token in text.lower().split():
		digest = hashlib.sha256(token.encode()).digest()
		index = int.from_bytes(digest[:4], "big") % EMBEDDING_DIM
		vector[index] += 1.0 if digest[4] % 2 == 0 else -1.0
	norm = math.sqrt(sum(v * v for v in vector)) or 1.0
	return [v / norm for v in vector]


def embed_text(text: str, task_type: str = "RETRIEVAL_DOCUMENT") -> list:
	"""Embedding for `text`; an all-zero vector for empty text."""
	if not text:
		return [0.0] * EMBEDDING_DIM

	if settings.EMBEDDING_BACKEND == "fake":
		return _fake_embedding(text)

	from google.genai import types

	result = _google_client().models.embed_content(
		model=settings.EMBEDDING_MODEL,
		contents=text,
		config=types.EmbedContentConfig(task_type=task_type),
	)
	if not getattr(result, "embeddings", None):
		raise ValueError("Embedding response contained no vectors")
	embedding = list(result.embeddings[0].values)
	logger.debug("Generated embedding (dim=%d)", len(embedding))
	return embedding
