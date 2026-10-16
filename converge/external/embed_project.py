from external.embedding import embed_text


def embed_semantic_text_project(text: str) -> list:
	"""Project semantic text → embedding vector."""
	return embed_text(text, task_type="RETRIEVAL_DOCUMENT")
