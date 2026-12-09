# API
Base: /api/. Auth header: `Authorization: Bearer <access>`. Schema: /api/schema/

| Access | Method and path |
|---|---|
| Public | POST register/, login/, refresh/, password-reset/, password-reset/confirm/, assistant/ |
| Public | GET availability/, impact/, schema/ |
| User | GET, PUT donor/ ; GET, PATCH me/ ; GET dashboard/ |
| User | GET, POST inbox/ ; POST invitations/{id}/respond/ |
| User | POST sms/, sms/confirm/ ; GET, POST, DELETE push/ |
| Owner | GET, POST requests/ ; GET requests/{id}/ ; POST requests/{id}/cancel/ |
| Owner | GET requests/{id}/matches/, requests/{id}/history/ ; GET, POST requests/{id}/contacts/ |
| Staff | POST donations/ ; GET forecast/ |
| Staff | GET admin/donors/, admin/overview/, admin/report/ |
| Staff | POST admin/donors/{id}/verify/, admin/users/{id}/active/ |
