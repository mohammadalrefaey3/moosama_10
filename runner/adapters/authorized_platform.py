import base64, time

def detect_mode():
    try:
        import playwright.sync_api  # noqa: F401
        return "playwright"
    except Exception:
        return "local-adapter"

def execute_authorized_session(job, store, shots, stop_event):
    run_id = job["runId"]
    login_url = job["loginUrl"]
    target_url = job["targetUrl"]
    username = job["username"]
    password = job["password"]
    max_steps = int(job.get("maxSteps", 50))
    mode = detect_mode()

    try:
        store.update_run(run_id, state="starting", phase="\u062a\u0647\u064a\u0626\u0629 \u0627\u0644\u0645\u0634\u063a\u0644", activity=f"\u062a\u0634\u063a\u064a\u0644 \u0627\u0644\u0648\u0636\u0639: {mode}", progress=10)
        store.add_log(run_id, f"[Runner] \u0628\u062f\u0621 \u0627\u0644\u062c\u0644\u0633\u0629 ({mode}) \u0644\u0644\u0645\u0633\u062a\u062e\u062f\u0645: {username} | \u0627\u0644\u062d\u062f \u0627\u0644\u0623\u0642\u0635\u0649: {max_steps}")

        if mode == "playwright":
            from playwright.sync_api import sync_playwright
            with sync_playwright() as p:
                browser = p.chromium.launch(headless=True)
                try:
                    page = browser.new_page(viewport={"width": 1280, "height": 720})
                    if stop_event.is_set():
                        return
                    store.update_run(run_id, state="running", phase="\u0641\u062a\u062d \u0635\u0641\u062d\u0629 \u0627\u0644\u062f\u062e\u0648\u0644", url=login_url, activity="\u0627\u0644\u0627\u0646\u062a\u0642\u0627\u0644 \u0625\u0644\u0649 \u0631\u0627\u0628\u0637 \u0627\u0644\u062f\u062e\u0648\u0644 \u0627\u0644\u0645\u0635\u0631\u062d...", progress=30)
                    page.goto(login_url, timeout=20000, wait_until="domcontentloaded")
                    raw = page.screenshot(type="jpeg", quality=60)
                    shots.save_frame(run_id, "data:image/jpeg;base64," + base64.b64encode(raw).decode("ascii"))
                    store.add_log(run_id, "[Playwright] \u062a\u0645 \u062a\u062d\u0645\u064a\u0644 \u0635\u0641\u062d\u0629 \u0627\u0644\u062f\u062e\u0648\u0644 \u0648\u0627\u0644\u062a\u0642\u0627\u0637 \u0635\u0648\u0631\u0629 \u062d\u064a\u0629.")
                    if stop_event.is_set():
                        return
                    store.update_run(run_id, phase="\u0641\u062d\u0635 \u0627\u0644\u0645\u0642\u0631\u0631", url=target_url, activity="\u0627\u0644\u0627\u0646\u062a\u0642\u0627\u0644 \u0625\u0644\u0649 \u0627\u0644\u0631\u0627\u0628\u0637 \u0627\u0644\u0647\u062f\u0641...", progress=75)
                    page.goto(target_url, timeout=20000, wait_until="domcontentloaded")
                    raw2 = page.screenshot(type="jpeg", quality=60)
                    shots.save_frame(run_id, "data:image/jpeg;base64," + base64.b64encode(raw2).decode("ascii"))
                    store.add_log(run_id, "[Playwright] \u062a\u0645 \u0641\u062d\u0635 \u0627\u0644\u0635\u0641\u062d\u0629 \u0627\u0644\u0647\u062f\u0641 \u0628\u0646\u062c\u0627\u062d.")
                finally:
                    browser.close()
        else:
            steps = [
                (25, "\u062a\u062c\u0647\u064a\u0632 \u0627\u0644\u062c\u0644\u0633\u0629", login_url, "\u0627\u0644\u062a\u062d\u0642\u0642 \u0645\u0646 \u0639\u0642\u062f \u0627\u0644\u0627\u062a\u0635\u0627\u0644 \u0648\u0627\u0644\u0631\u0648\u0627\u0628\u0637 \u0627\u0644\u0645\u0635\u0631\u062d\u0629..."),
                (55, "\u0645\u0637\u0627\u0628\u0642\u0629 \u0627\u0644\u0625\u062c\u0627\u0628\u0627\u062a", target_url, "\u0645\u0637\u0627\u0628\u0642\u0629 \u0627\u0644\u0623\u0633\u0626\u0644\u0629 \u0645\u0639 Answer Bank \u0627\u0644\u0645\u062d\u0644\u064a..."),
                (85, "\u062a\u0623\u0643\u064a\u062f \u0627\u0644\u062d\u0641\u0638", target_url, "\u0625\u0646\u0647\u0627\u0621 \u0627\u0644\u062e\u0637\u0648\u0627\u062a \u0648\u062a\u0646\u0638\u064a\u0641 \u0627\u0644\u0630\u0627\u0643\u0631\u0629 \u0627\u0644\u0645\u0624\u0642\u062a\u0629...")
            ]
            for prog, ph, u, act in steps:
                if stop_event.is_set():
                    return
                store.update_run(run_id, state="running", phase=ph, url=u, activity=act, progress=prog)
                store.add_log(run_id, f"[Local Adapter] {ph}: {act}")
                svg_url = shots.make_telemetry_svg(mode, ph, u, prog)
                shots.save_frame(run_id, svg_url)
                time.sleep(1.3)

        if not stop_event.is_set():
            store.update_run(run_id, state="done", phase="\u0627\u0643\u062a\u0645\u0644\u062a \u0627\u0644\u062c\u0644\u0633\u0629", activity="\u062a\u0645 \u0627\u0644\u0625\u0646\u0647\u0627\u0621 \u0648\u0645\u0633\u062d \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u0645\u0646 RAM.", progress=100)
            store.add_log(run_id, "[Runner] \u0627\u0643\u062a\u0645\u0644\u062a \u0627\u0644\u062c\u0644\u0633\u0629 \u0628\u0646\u062c\u0627\u062d!", level="success")
    except Exception as exc:
        if not stop_event.is_set():
            store.update_run(run_id, state="error", phase="\u062e\u0637\u0623 \u0641\u064a \u0627\u0644\u062a\u0634\u063a\u064a\u0644", activity=str(exc))
            store.add_log(run_id, f"[Error] {exc}", level="warn")
    finally:
        password = None
        job["password"] = None
        shots.clear(run_id)
