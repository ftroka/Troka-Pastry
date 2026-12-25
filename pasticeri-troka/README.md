# Pasticeri Troka – website

Online shop for **Pasticeri Troka**, Rruga Ramiz Aranitasi, Ballsh.

- **Frontend:** React 18 + Vite (Albanian)
- **Backend:** Java 21, Spring Boot 3.3 (REST API, JWT login)
- **Database:** SQL. H2 file database for development, PostgreSQL for production

## What is included (Phase 1 + part of Phase 2)

| Area | Features |
|------|----------|
| Public site | Home, menu with categories and search, cart, order form (pickup or delivery) |
| Customers | Register, log in, "My orders" |
| Delivery | Zones: Ballsh, Mallakastër, Fier, Patos, Roskovec, other. **Delivery price is left empty on purpose**: the shop calls the customer, agrees the price (depends on quantity and place), then enters it in the admin panel |
| Payment | Cash or Western Union (marked paid manually by staff in the admin panel) |
| Chatbot | Floating chat in Albanian. Answers about hours, address, phone, delivery, payment, cakes and **real products and prices from the database**. If it does not understand, it sends the customer to the phone number |
| Admin panel (`/admin`) | Orders (status, payment status, delivery fee, create invoice), invoices (list, view, print), products (add/edit/hide), customers and daily stats (admin only) |
| Roles | `ADMIN` (everything), `STAFF` (orders and products), `CUSTOMER` |

## Run locally

Requirements: Java 21, Maven 3.9+, Node 20+.

```bash
# 1. Backend (http://localhost:8080)
cd backend
mvn spring-boot:run

# 2. Frontend (http://localhost:5173), in a second terminal
cd frontend
npm install
npm run dev
```

First start creates the admin account and four **sample** products (placeholder prices).
Default admin: `admin@pasticeritroka.al` / `ChangeMe123!`. **Change it** with environment variables
`TROKA_ADMIN_EMAIL` and `TROKA_ADMIN_PASSWORD` *before the first start* (the account is created only once).

## Production (Docker, PostgreSQL)

```bash
cp .env.example .env        # fill in DB_PASSWORD, TROKA_JWT_SECRET, TROKA_ADMIN_PASSWORD ...
docker compose up -d --build
```

Then put the domain in front (HTTPS via Caddy, Nginx + Let's Encrypt, or Cloudflare) and set
`TROKA_CORS_ORIGIN` to your site address. Back up the `dbdata` volume daily.

## Order flow

`NEW` → `CONFIRMED` (shop called the customer, price agreed) → `PREPARING` → `READY` → `DELIVERED` (or `CANCELLED`).

## Invoices (built into the program)

From an order in the admin panel, click **Krijo faturën**. The program:

- numbers invoices per year without gaps (`2026/000001`, `2026/000002`, ...)
- copies seller, buyer and lines at that moment (a later change does not alter an issued invoice)
- calculates net amount and VAT from the gross total (shop prices are treated as VAT-included)
- adds the delivery fee as its own line and blocks changing the fee once the invoice exists
- shows the invoice in the **Faturat** tab, with a **Printo** button

Set your real business details before use (environment variables or `application.properties`):
`TROKA_LEGAL_NAME`, `TROKA_NUIS`, `TROKA_BUSINESS_ADDRESS`. The VAT rate is `troka.invoice.vat-rate` (default 20).
Confirm the rate and the invoice content with your accountant.

### Important: this is not yet a fiscal invoice

In Albania a fiscal invoice is an XML document signed with a digital certificate (AKSHI) and sent to the tax
authority's system (CIS), which validates it and returns the NIVF number and the QR code. The program
does not do this yet, so the invoices it prints have no NIVF/QR and are internal documents.
The `Invoice` entity already has the fields `fiscalStatus`, `fiscalNivf` and `fiscalQrUrl` for a future connection.
Until the connection to the tax authority exists and your accountant confirms it, keep issuing fiscal invoices
and receipts the way you do today.

<<<<<<< HEAD
=======
## Security before going live

- The source code contains **example** secrets for local use only (JWT secret, admin password). In production
  (`--spring.profiles.active=prod`, which Docker uses) the server **refuses to start** if they were not replaced
  with `TROKA_JWT_SECRET` and `TROKA_ADMIN_PASSWORD`.
- Login is limited to 5 wrong attempts per 15 minutes for the same email and IP address.
- Never commit `.env` or `backend/data/` (both are in `.gitignore`).
- Run the tests before every push: `cd backend && mvn test`.

>>>>>>> origin/main
## Chatbot

`backend/src/main/java/al/troka/service/ChatService.java` is rule-based (no external AI service, no cost, no
invented prices). It can later be swapped for an AI-powered version behind the same `/api/chat` endpoint.

## Still to do

- Real menu, prices, photos and logo (the logo is currently a text mark "T")
- Domain and hosting
- Connection to the tax authority fiscalization system (CIS): certificate, signed XML, NIVF/QR
- Image upload from the admin panel (for now: paste an image URL)
- Custom cake builder, loyalty points, reviews, gallery (later phases)
<<<<<<< HEAD
- Automated tests
=======
- More automated tests (only invoices, chat text handling and login limiting are covered)
- Limits for registration and chatbot requests (spam protection)
>>>>>>> origin/main
