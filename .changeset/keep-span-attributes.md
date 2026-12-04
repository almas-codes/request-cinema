---
"@request-cinema/otlp": patch
---

Fix: the OTLP decoder dropped span attributes, so attributes such as `code.file.path` never reached the normalized trace. Attributes are now passed through.
