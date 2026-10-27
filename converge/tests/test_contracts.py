"""The ML side of the API ↔ ML contracts in /contracts (the API's tests check the other side)."""
import pytest
from jsonschema import Draft202012Validator

from tests.conftest import project_payload, resume_payload

pytestmark = pytest.mark.django_db


def errors(schema, instance):
	return [e.message for e in Draft202012Validator(schema).iter_errors(instance)]


def test_fixture_payloads_match_the_request_contracts(contract):
	assert errors(contract("ml/resume-upsert.request.schema.json"), resume_payload(1, user_id=2)) == []
	assert errors(contract("ml/project-embed.request.schema.json"), project_payload(1)) == []


def test_contracts_reject_llm_reputation_and_unknown_project_types(contract):
	bad_resume = resume_payload(1)
	bad_resume["resume_json"]["reputation_signals"]["average_rating"] = 5
	assert errors(contract("ml/resume-upsert.request.schema.json"), bad_resume)
	assert errors(contract("ml/project-embed.request.schema.json"), project_payload(1, project_type="Software Development"))


def test_accepts_every_contract_shaped_payload(client):
	assert client.post("/api/resume/json/", resume_payload(1, user_id=2), format="json").status_code == 201
	assert client.post("/api/project/embed/", project_payload(1), format="json").status_code == 201


def test_match_response_matches_the_contract(client, contract):
	client.post("/api/resume/json/", resume_payload(1), format="json")
	client.post("/api/project/embed/", project_payload(1), format="json")
	response = client.post("/api/project/match/1/?top=5", {}, format="json")
	assert errors(contract("ml/match.response.schema.json"), response.json()) == []


def test_scoring_weights_match_the_published_contract():
	"""The landing page explains matching with these numbers; they must be the matcher's own."""
	import json
	from pathlib import Path

	from external import match_users_to_projects as m

	weights = json.loads((Path(__file__).resolve().parents[2] / "contracts" / "matching-weights.json").read_text())
	assert m.PROJECT_TYPE_ALPHA == weights["alpha"]
	assert m.C_WEIGHTS == weights["capability"]
	assert m.T_WEIGHTS == weights["trust"]
	assert m.SEMANTIC_THRESHOLDS["meaningful"][0] == weights["semanticGate"]
	assert m.PROJECT_TYPE_EXPERIENCE == weights["experiencePreference"]
