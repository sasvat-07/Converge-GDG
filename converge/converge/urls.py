"""
Converge Embedding & Matching Microservice

Receives parsed JSONs from the Spring Boot API, generates semantic text + embeddings and ranks
candidates for projects. Every endpoint except /health requires the service token.
"""
from django.conf import settings
from django.contrib import admin
from django.urls import include, path

from converge import views as core_views

urlpatterns = [
	path("health/", core_views.health_check, name="health-check"),
	path("health", core_views.health_check, name="health-check-no-slash"),
	path("api/", core_views.api_info, name="api-info"),
	path("api/resume/", include("resumes.urls")),
	path("api/project/", include("projects.urls")),
	path("api/ratings/", include("ratings.urls")),
]

if settings.ADMIN_ENABLED:
	urlpatterns.append(path("admin/", admin.site.urls))
