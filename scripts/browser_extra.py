"""Desktop scroll, CSV and password reset checks. Same setup as browser_test.py; API_LOG = file with console emails."""
import os, re, time
from playwright.sync_api import sync_playwright
BASE, name, results = "http://localhost:3000", f"x{int(time.time())}", {}

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("BROWSER_PATH"))

    def new():
        page = browser.new_context(viewport={"width": 1366, "height": 768}, accept_downloads=True).new_page()
        page.set_default_timeout(12000)
        return page

    def go(page, path):
        page.goto(BASE + path)
        page.wait_for_load_state("networkidle")

    def submit(page, fields, button, expect):
        form = page.locator("form", has=page.get_by_role("button", name=button, exact=True))
        for key, value in fields.items():
            form.locator(f"[name={key}]").fill(value)
        form.get_by_role("button", name=button, exact=True).click()
        page.wait_for_selector(f"text={expect}")

    def check(label, fn):
        try:
            fn()
            results[label] = "PASS"
        except Exception as e:
            results[label] = "FAIL " + str(e).split("\n")[0]

    def scroll():
        page = new()
        go(page, "/")
        dot = lambda: page.locator(".traveller").bounding_box()["x"]
        before = dot()
        page.mouse.wheel(0, 3000)
        page.wait_for_timeout(1500)
        assert dot() > before + 20, "dot did not move"
        assert not page.evaluate("document.documentElement.scrollWidth > innerWidth"), "sideways scroll"

    def csv_download():
        page = new()
        go(page, "/account")
        submit(page, {"username": os.environ["STAFF_USER"], "password": os.environ["STAFF_PASSWORD"]}, "Log in", "You are logged in.")
        go(page, "/manage")
        with page.expect_download() as d:
            page.click("text=Download requests CSV")
        assert open(d.value.path()).readline().startswith("id,blood_group")

    def reset():
        page = new()
        go(page, "/account")
        submit(page, {"username": name, "password": "Demo-Pass-9431"}, "Create account", "You are logged in.")
        go(page, "/settings")
        submit(page, {"email": f"{name}@example.com", "password": "Demo-Pass-9431"}, "Save email", "Saved.")
        go(page, "/account")
        page.click("text=Log out")
        go(page, "/settings")
        submit(page, {"email": f"{name}@example.com"}, "Send reset code", "a code was sent")
        time.sleep(1)
        uid, code = re.findall(r"User ID: (\d+)\s+Code: (\S+)", open(os.environ["API_LOG"]).read())[-1]
        submit(page, {"uid": uid, "token": code, "password": "New-Pass-9431"}, "Change password", "Password changed.")
        go(page, "/account")
        submit(page, {"username": name, "password": "New-Pass-9431"}, "Log in", "You are logged in.")

    for label, fn in (("desktop scroll", scroll), ("csv download", csv_download), ("password reset", reset)):
        check(label, fn)
    browser.close()

print(results)
raise SystemExit(any(v != "PASS" for v in results.values()))
