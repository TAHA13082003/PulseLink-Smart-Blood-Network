# PulseLink চালানোর গাইড

## লাগবে
Docker Desktop (চালু অবস্থায়)। smoke test-এর জন্য Python।

## চালানো (PulseLink ফোল্ডারের ভিতরে)
1. `.env.example` কপি করে `.env` বানান। `SECRET_KEY`-তে অন্তত ৫০ অক্ষরের এলোমেলো লেখা আর `POSTGRES_PASSWORD`-এ একটি পাসওয়ার্ড দিন।
2. `docker compose up --build`
3. নতুন টার্মিনালে: `docker compose exec api python manage.py seed_demo`
4. `docker compose exec api python manage.py createsuperuser`
5. ব্রাউজারে http://localhost:3000 (অ্যাডমিন: http://localhost:8000/admin/)

বন্ধ করতে: `docker compose down`

## ডেমো দেখানোর ধাপ
ডোনার ও রিকোয়েস্টারের জন্য দুটি আলাদা অ্যাকাউন্ট খুলুন (আলাদা ব্রাউজার বা incognito)।
1. ডোনার: Donor profile পূরণ করুন (যেমন O-, 23.80, 90.40)।
2. অ্যাডমিন: /account-এ লগইন করে /manage-এ ডোনার Verify করুন।
3. রিকোয়েস্টার: Blood requests-এ একই লোকেশনে A+ রিকোয়েস্ট দিন, Find donors, তারপর Ask to donate।
4. ডোনার: Inbox-এ নম্বর দিয়ে Accept করুন।
5. রিকোয়েস্টার: আবার Find donors চাপলে নম্বর দেখা যাবে।

## সমস্যা হলে
- "set SECRET_KEY" বা "set POSTGRES_PASSWORD": `.env` ফাইল ঠিক করুন।
- পোর্ট ব্যস্ত: 3000 বা 8000 ব্যবহার করা অন্য প্রোগ্রাম বন্ধ করুন।
- ডাটাবেস পাসওয়ার্ড বদলানোর পর কানেক্ট না হলে: `docker compose down -v` (সব ডাটা মুছে যাবে)।
- লগ দেখতে: `docker compose logs api web worker`

## সীমাবদ্ধতা
শুধু লোকাল ডেমো। SMS/push-এর জন্য `.env`-এ key লাগবে। ইমেইল ডিফল্টভাবে লগে দেখায়।
Forecast ও assistant ডেমো-পর্যায়ের। রক্ত দেওয়া-নেওয়ার সিদ্ধান্ত স্বাস্থ্যকর্মী নেবেন।

## SMS ও push চালু করা
- Push: `docker compose exec api python manage.py gen_vapid` চালিয়ে দুটি লাইন `.env`-এ বসান।
- SMS: Twilio-র TWILIO_SID, TWILIO_TOKEN, TWILIO_FROM `.env`-এ দিন।
- তারপর `docker compose up -d`, এবং Settings পেজ থেকে চালু করুন।
