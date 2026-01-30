# llm-proxy

OpenAI-kompatibler Chat-Completions-Proxy, der Anfragen an OpenRouter weiterleitet und den API-Key/Model fixiert.

## Nutzung

1) Umgebung setzen

- `.env` aus `.env.example` erstellen
- `OPENROUTER_API_KEY` und optional `FIXED_MODEL` setzen

2) Starten

- Lokal: `npm install` und `npm start`
- Docker: `docker compose up --build`

## Endpoints

- `POST /api/v1/chat/completions`
- `GET /health`

## Beispiel-Request

`POST /api/v1/chat/completions` mit OpenAI-Request-Body. `model` wird überschrieben, falls `FIXED_MODEL` gesetzt ist.
