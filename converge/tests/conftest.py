import json
from pathlib import Path

import pytest
from rest_framework.test import APIClient

CONTRACTS = Path(__file__).resolve().parents[2] / "contracts"


@pytest.fixture
def client():
	"""An API client that authenticates like the Spring API does."""
	c = APIClient()
	c.credentials(HTTP_X_SERVICE_TOKEN="test-service-token")
	return c


@pytest.fixture
def anonymous():
	return APIClient()


@pytest.fixture
def contract():
	def load(name):
		return json.loads((CONTRACTS / name).read_text())

	return load


def resume_payload(resume_id, user_id=None, skills=("Python", "Django"), availability="high", completed=0, **extra):
	"""A resume document shaped exactly like the Spring API's MlPayloadFactory output."""
	body = {
		"resume_id": resume_id,
		"resume_json": {
			"profile": {"name": f"Member {resume_id}", "availability": availability},
			"skills": {"programming_languages": list(skills), "frameworks_libraries": []},
			"experience_level": {"overall": "intermediate"},
			"reputation_signals": {"completed_projects": completed, "dropped_projects": 0},
			**extra,
		},
	}
	if user_id is not None:
		body["user_id"] = user_id
	return body


def project_payload(project_id, skills=("Python", "Django"), project_type="hackathon"):
	return {
		"project_id": project_id,
		"parsed_json": {
			"title": "Campus helper",
			"description": "A Django web app for students",
			"required_skills": list(skills),
			"preferred_technologies": [],
			"domains": ["Education"],
			"project_type": project_type,
			"project_category": "WEB_APP",
			"team_size": 0,
			"created_at": "2026-10-16T10:00:00Z",
		},
	}
