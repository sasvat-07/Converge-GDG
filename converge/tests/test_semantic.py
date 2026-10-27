from external.embedding import EMBEDDING_DIM, embed_text
from external.semantic import build_semantic_text
from external.semantic_project import build_semantic_text_project


def test_resume_semantic_text_includes_skills_and_projects():
	text = build_semantic_text(
		{
			"skills": {"programming_languages": ["Python", "Go"], "core_cs_concepts": ["Graphs"]},
			"projects": [{"title": "Router", "description": "fast", "technologies": ["Go"]}],
		}
	)
	assert "SKILLS:" in text and "Python" in text
	assert "CORE COMPUTER SCIENCE" in text
	assert "Router" in text


def test_project_semantic_text_includes_requirements_and_type():
	text = build_semantic_text_project(
		{"title": "Bot", "description": "chat", "required_skills": ["Python"], "project_type": "research"}
	)
	assert "PROJECT REQUIREMENTS" in text and "Python" in text
	assert "RESEARCH" in text


def test_fake_embeddings_are_deterministic_unit_vectors():
	a = embed_text("python django web")
	b = embed_text("python django web")
	assert a == b and len(a) == EMBEDDING_DIM
	assert abs(sum(v * v for v in a) - 1.0) < 1e-9
	assert embed_text("") == [0.0] * EMBEDDING_DIM
