import express from "express";
import rateLimit from "express-rate-limit";
import { request } from "undici";

const app = express();

const PORT = process.env.PORT ? Number(process.env.PORT) : 8080;
const TARGET_BASE_URL = process.env.TARGET_BASE_URL || "https://openrouter.ai/api/v1";
const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
const FIXED_MODEL = process.env.FIXED_MODEL || "";

if (!OPENROUTER_API_KEY) {
  // eslint-disable-next-line no-console
  console.error("Missing OPENROUTER_API_KEY env var");
  process.exit(1);
}

app.disable("x-powered-by");
app.use(express.json({ limit: "1mb" }));

// CORS
app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }
  next();
});

app.use(
  rateLimit({
    windowMs: 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
  })
);

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.post("/api/v1/chat/completions", async (req, res) => {
  try {
    const body = req.body;

    if (!body || !Array.isArray(body.messages) || body.messages.length === 0) {
      return res.status(400).json({
        error: {
          message: "messages array is required",
          type: "invalid_request_error",
        },
      });
    }

    for (const msg of body.messages) {
      if (!msg || typeof msg.role !== "string") {
        return res.status(400).json({
          error: {
            message: "each message must have a role",
            type: "invalid_request_error",
          },
        });
      }
    }

    const outboundBody = {
      ...body,
      model: FIXED_MODEL || body.model,
    };

    const targetUrl = `${TARGET_BASE_URL.replace(/\/$/, "")}/chat/completions`;

    const headers = {
      "content-type": "application/json",
      authorization: `Bearer ${OPENROUTER_API_KEY}`,
    };

    const { statusCode, headers: respHeaders, body: respBody } = await request(
      targetUrl,
      {
        method: "POST",
        headers,
        body: JSON.stringify(outboundBody),
      }
    );

    res.status(statusCode);
    if (respHeaders["content-type"]) {
      res.setHeader("content-type", respHeaders["content-type"]);
    }

    if (respHeaders["transfer-encoding"]) {
      res.setHeader("transfer-encoding", respHeaders["transfer-encoding"]);
    }

    respBody.pipe(res);
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error(error);
    res.status(500).json({
      error: {
        message: "proxy_error",
        type: "server_error",
      },
    });
  }
});

app.use((req, res) => {
  res.status(404).json({
    error: {
      message: `Not found: ${req.method} ${req.path}`,
      type: "not_found",
    },
  });
});

app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`llm-proxy listening on ${PORT}`);
});
