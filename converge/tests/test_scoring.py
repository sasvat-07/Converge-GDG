"""The two-layer matching maths (external/match_users_to_projects.py)."""
import math

import pytest

from external import match_users_to_projects as m


def test_semantic_gate_bands():
	assert m.semantic_relevance_filter([1, 0], [1, 0])[0:3:2] == (True, "strong")
	assert m.semantic_relevance_filter([1, 0], [0, 1])[0:3:2] == (False, "unrelated")
	passes, score, label = m.semantic_relevance_filter([1, 0], [0.4, math.sqrt(1 - 0.16)])
	assert passes and label == "meaningful" and score == pytest.approx(0.4)
	# 0.30–0.35 is rejected as borderline (documented behaviour of the current model).
	assert m.semantic_relevance_filter([1, 0], [0.32, math.sqrt(1 - 0.32**2)])[2] == "borderline"


def test_skill_match_is_case_insensitive_overlap():
	user = {"programming_languages": ["python", "Java"], "frameworks_libraries": ["React"]}
	assert m.score_skill_match(["Python", "React", "Go"], user) == pytest.approx(2 / 3)
	assert m.score_skill_match([], user) == 1.0
	assert m.score_skill_match(["Rust"], {}) == 0.0


@pytest.mark.parametrize(
	"project_type, level, expected",
	[
		("hackathon", "beginner", 1.0),
		("research", "beginner", 0.7),
		("research", "advanced", 1.0),
		("open_source", "advanced", 0.7),
		("unknown_type", "intermediate", 1.0),
	],
)
def test_experience_alignment(project_type, level, expected):
	assert m.score_experience_alignment(project_type, level) == expected


def test_reliability_shrinks_to_the_prior_without_history():
	no_history = m.score_reliability(0, 0, "medium")
	assert no_history == pytest.approx(m.RELIABILITY_PRIOR)
	experienced = m.score_reliability(10, 0, "high")
	assert experienced > no_history
	assert 0 <= m.score_reliability(0, 10, "low") <= 1


def test_rating_score_normalises_one_to_five():
	assert m.score_rating(1.0) == 0.0
	assert m.score_rating(5.0) == 1.0
	assert m.score_rating(3.0) == 0.5
	assert m.score_rating(0) == 0.5


def test_final_score_uses_the_project_type_alpha():
	research = m.compute_final_score(1.0, 0.0, "research")
	assert research["final_score"] == pytest.approx(0.70)
	default = m.compute_final_score(1.0, 0.0, "not-a-type")
	assert default["alpha"] == 0.65


def test_capability_and_trust_are_bounded():
	cap = m.compute_capability_score([1, 0], [1, 0], "hackathon", ["Python"], {"programming_languages": ["Python"]}, "beginner")
	assert cap["capability_score"] == pytest.approx(1.0)
	trust = m.compute_trust_score(5.0, 20, 0, "high")
	assert 0 <= trust["trust_score"] <= 1
