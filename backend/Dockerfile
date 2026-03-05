FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

# System deps for psycopg2 / Pillow
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    libpq-dev \
    gcc \
    && rm -rf /var/lib/apt/lists/*

COPY requirements-docker.txt /app/requirements.txt
RUN pip install --no-cache-dir -r /app/requirements.txt && pip install --no-cache-dir gunicorn

COPY . /app

# Create folders for static/media
RUN mkdir -p /app/staticfiles /app/media

EXPOSE 8000

# Collect static on container start (safe for dev/prod)
CMD ["bash", "-lc", "python manage.py collectstatic --noinput || true && gunicorn app.wsgi:application --bind 0.0.0.0:8000 --workers 3 --timeout 120"]
