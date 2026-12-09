"""Browser flow test. Needs: pip install playwright; a running app; a staff account in STAFF_USER/STAFF_PASSWORD."""
import os, random, time
from datetime import date, timedelta
from playwright.sync_api import sync_playwright
BASE, PASSWORD, stamp = "http://localhost:3000", "Demo-Pass-9431", int(time.time())
errors = []
lat, lng = f"{random.uniform(-60, 60):.2f}", f"{random.uniform(-170, 170):.2f}"  # isolate repeat runs

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("BROWSER_PATH"), args=["--use-gl=swiftshader", "--enable-unsafe-swiftshader"])

    def user(name, password=PASSWORD, button="Create account"):
        page = browser.new_context(viewport={"width": 390, "height": 800}).new_page()
        page.set_default_timeout(15000)
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(BASE + "/account")
        page.wait_for_load_state("networkidle")
        page.fill("[name=username]", name)
        page.fill("[name=password]", password)
        page.click(f"button:text-is('{button}')")
        page.wait_for_selector("text=You are logged in.")
        return page

    def go(page, path):
        page.goto(BASE + path)
        page.wait_for_load_state("networkidle")
        if page.evaluate("document.documentElement.scrollWidth > window.innerWidth"):
            errors.append(f"sideways scroll on {path}")

    def press(page, label, expect):
        page.click(f"button:text-is('{label}')")
        page.wait_for_selector(f"text={expect}")

    donor, owner = user(f"b_donor{stamp}"), user(f"b_owner{stamp}")
    for path in ("/", "/about", "/faq", "/how-it-works", "/donors", "/help", "/settings", "/dashboard"):
        go(owner, path)
    go(owner, "/")
    owner.screenshot(path="/tmp/home.png")
    go(donor, "/donor")
    donor.fill("[name=latitude]", lat)
    donor.fill("[name=longitude]", lng)
    press(donor, "Save profile", "Profile saved.")
    staff = user(os.environ["STAFF_USER"], os.environ["STAFF_PASSWORD"], "Log in")
    go(staff, "/manage")
    staff.locator("li", has_text=f"b_donor{stamp}").get_by_role("button", name="Verify").click()
    staff.wait_for_selector("text=Remove verification")
    go(owner, "/requests")
    for key, value in {"units": "1", "hospital": "Browser Test", "latitude": lat, "longitude": lng, "required_date": str(date.today() + timedelta(days=2))}.items():
        owner.fill(f"[name={key}]", value)
    press(owner, "Create request", "Request created.")
    press(owner, "Find donors", "Ask to donate")
    press(owner, "Ask to donate", "Contact request sent.")
    go(donor, "/inbox")
    donor.fill("[name=phone]", "01000000000")
    press(donor, "Accept and share number", "Response saved.")
    press(owner, "Find donors", "01000000000")
    owner.click("text=Details")
    owner.wait_for_selector("text=History")
    browser.close()

print("ERRORS:", errors) if errors else print("BROWSER TEST PASSED")
raise SystemExit(bool(errors))
