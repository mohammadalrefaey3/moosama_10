from adapters.authorized_platform import execute_authorized_session

def run_job(job, store, shots):
    run = store.get_run(job["runId"])
    if not run:
        job["password"] = None
        return
    execute_authorized_session(job, store, shots, run["stop_event"])
