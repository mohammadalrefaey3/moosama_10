# Local Runner API Contract
- Base URL: http://127.0.0.1:8787
- Required Header: X-Tab-Id (generated per browser session)
- Security: Passwords are accepted only in POST /api/solve/start, held in worker RAM only, never logged, and wiped on completion or stop.
