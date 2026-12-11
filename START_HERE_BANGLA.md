# PulseLink চালু করার সহজ নিয়ম

## সবচেয়ে সহজ পদ্ধতি: Docker
1. Mac-এ Docker Desktop install করে open করো।
2. এই `PulseLink` folder-টি VS Code-এ open করো।
3. VS Code Terminal-এ চালাও:

```bash
docker compose up --build
```

4. Browser-এ যাও: **http://localhost:5173**
5. Backend API: **http://localhost:8000/api/**

প্রথমবার চালু হতে কিছু সময় লাগতে পারে, কারণ Docker database ও প্রয়োজনীয় package install করবে। বন্ধ করতে Terminal-এ `Ctrl + C` চাপবে।

## Docker ছাড়া চালাতে চাইলে
দুটি আলাদা Terminal লাগবে। বিস্তারিত `README.md`-এর Option B দেখো। Backend-এর জন্য Python, frontend-এর জন্য Node.js লাগবে।

## ব্যবহার
1. Join PulseLink দিয়ে account খোলো।
2. Dashboard থেকে Become a donor চাপলে donor directory-তে profile আসবে।
3. Blood Requests থেকে রোগীর জন্য request তৈরি করো।
4. Find Donors থেকে donor খুঁজে Request contact পাঠাও।
5. Donor নিজের Dashboard-এ request পেয়ে Accept বা Reject করবে।
6. Accept হলে Request Case Room-এ দুই পক্ষ message করতে পারবে।

**সতর্কতা:** এটি academic/local development project। বাস্তব চিকিৎসা সিদ্ধান্তের বিকল্প নয়। Blood compatibility, crossmatch ও final donor eligibility হাসপাতালের medical team নির্ধারণ করবে।

## Donor request & Accept workflow (updated)
1. Register/login as a requester and publish a blood request.
2. PulseLink checks the requested blood group against compatible donor groups and checks donor availability plus the 90-day recovery rule.
3. For each matching eligible donor, the backend creates a pending Contact Request and a notification.
4. The donor opens Dashboard → Incoming donor contact requests, reviews the patient/blood group/hospital details, then chooses Accept or Reject.
5. The requester receives a notification. After Accept, both participants can open the request case room and use private in-app messaging.
6. The same donor/request pair cannot receive duplicate contact requests.

If you already have the containers running, save these updated files and run `docker compose up --build` from the project folder. The backend source is bind-mounted, so Django autoreload should also pick up Python changes; restart the stack if the frontend does not refresh.


## Donor request & Accept workflow (updated)
1. Register/login as a requester and publish a blood request.
2. PulseLink checks the requested blood group against compatible donor groups and checks donor availability plus the 90-day recovery rule.
3. For each matching eligible donor, the backend creates a pending Contact Request and a notification.
4. The donor opens Dashboard → Incoming donor contact requests, reviews the patient/blood group/hospital details, then chooses Accept or Reject.
5. The requester receives a notification. After Accept, both participants can open the request case room and use private in-app messaging.
6. The same donor/request pair cannot receive duplicate contact requests.

If you already have the containers running, save these updated files and run `docker compose up --build` from the project folder. Restart the stack if the frontend does not refresh.


### Existing requests
The donor dashboard now synchronizes older active blood requests too. When a donor opens the dashboard, PulseLink checks for compatible requests and creates any missing pending contact records, so earlier requests can also appear in the Accept/Reject list.
