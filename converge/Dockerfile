FROM python:3.13-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1

WORKDIR /app
COPY requirements.txt .
# pip is removed afterwards: the app never needs it, and its vendored copies of urllib3/msgpack
# lag behind and show up in image scans.
RUN pip install --root-user-action=ignore --upgrade pip "setuptools>=78.1.1" \
    && pip install --root-user-action=ignore -r requirements.txt \
    && pip uninstall --root-user-action=ignore -y pip

COPY . .
# Collect admin/DRF static files at build time (served by WhiteNoise). Dummy key: build only.
RUN SECRET_KEY=build-only DB_ENGINE=sqlite python manage.py collectstatic --noinput -v0

RUN useradd --system --uid 10001 app
USER app

EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD python -c "import urllib.request,sys; sys.exit(0 if urllib.request.urlopen('http://localhost:8000/health', timeout=4).status == 200 else 1)"

# Migrations run as a separate one-shot step (see compose.yml), not on every start.
CMD ["gunicorn", "--bind", "0.0.0.0:8000", "--workers", "3", "--timeout", "60", "--access-logfile", "-", "converge.wsgi:application"]
