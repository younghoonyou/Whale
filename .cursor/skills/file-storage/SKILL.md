---

# `file-storage/SKILL.md`

```md
---

name: file-storage
description: >
File and object-storage architecture for Whale. Use when implementing coach
profile images, certification uploads, training videos, message attachments,
presigned URLs, storage metadata, upload validation, privacy, retention, or
file access authorization.
paths:

- "backend/app/\*_/_.py"

---

# Whale File Storage

Whale stores several classes of files:

```text
coach profile images
coach certification documents
optional training/playing videos
message attachments
```
