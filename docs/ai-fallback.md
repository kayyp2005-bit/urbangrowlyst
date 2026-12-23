# AI model fallback and pre-written replies

Settings → AI Assistant can hold **two model IDs** on the same provider
and API key:

| Field | Used when |
| --- | --- |
| **Model** | Every normal draft / auto-reply call |
| **Fallback model** | The primary call throws — bad model ID, provider outage, rate limit, timeout, empty response |

Both models are validated when you save (the fallback is skipped when
left blank or when it matches the primary). Usage is logged against the
model that actually answered.

## What happens when both fail

The **auto-reply bot** answers from `src/lib/ai/canned-responses.json`
instead of leaving the customer on read. The file is read at request
time, so editing it only requires a redeploy (no migration).

```json
{
  "default": "Thanks for your message! A team member will get back to you shortly.",
  "entries": [
    {
      "id": "pricing",
      "keywords": ["price", "pricing", "how much"],
      "response": "Thanks for your interest! Our team will follow up with current pricing."
    }
  ]
}
```

Matching rules:

* The customer's **latest message** is lower-cased, accent-stripped,
  and punctuation is collapsed to spaces.
* Single-word keywords match whole words only (`hi` does not match
  `this`).
* Multi-word keywords match phrases (`how much`, `not working`).
* Non-spaced scripts (CJK etc.) fall back to substring matching.
* The entry with the most matched keyword characters wins, so
  `order status` beats `order`.
* If nothing matches, `default` is sent. Set `default` to `""` to send
  nothing when every model fails.

The inbox's **Draft with AI** button does not send canned replies — it
has no customer-facing send step and returns the provider error so the
agent can retry or write the message themselves.

## Behaviour notes

* A canned reply uses the same per-conversation reply cap, rate limit,
  and "newer inbound arrived" guard as a model reply.
* It is sent with the normal AI marker (`aiGenerated: true`), so it
  appears in the thread like any other bot reply.
* Handoff is **not** triggered for a canned reply. A human still sees
  the conversation in the inbox; nothing is paused.
