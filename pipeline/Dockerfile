FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1

WORKDIR /pipeline

COPY pyproject.toml ./
COPY src ./src
RUN pip install .

COPY donnees_manuelles ./donnees_manuelles

ENTRYPOINT ["python", "-m", "pipeline"]
CMD ["tout"]
