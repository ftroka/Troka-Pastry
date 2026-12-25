AUDIT – Pasticeri Troka

Data: 25 dhjetor 2026. Ky dokument përmbledh çfarë është bërë deri tani, çfarë është provuar vërtet dhe çfarë mbetet.

1. Çfarë është ndërtuar

Teknologjia: React 18 + Vite (faqja), Java 21 + Spring Boot 3.3 (serveri), databaza SQL (H2 në zhvillim, PostgreSQL në prodhim).

Për klientët

Kryefaqja, Menuja me kategori dhe kërkim, shporta, forma e porosisë (marrje në dyqan ose dërgesë)
Regjistrim dhe hyrje me email, "Porositë e mia". Porosia pa llogari lejohet
Dërgesa në Ballsh, Mallakastër, Fier dhe zona të tjera. Çmimi i transportit caktohet pas bisedës me klientin
Pagesa me para në dorë ose Western Union
Chatbot në shqip (përgjigje me rregulla, jo AI) për produkte, çmime, dërgesë dhe orar

Për pronarin dhe stafin (Paneli)

Porositë: statusi, pagesa, çmimi i transportit
Produktet: shtim, ndryshim, disponueshmëri, të preferuarat, ngarkim fotoje
Klientët dhe statistikat (vetëm admini)
Faturat e brendshme: numër rrjedhës (2026/000001), TVSH 20%, printim
Rolet: CUSTOMER, STAFF, ADMIN

Siguria

Çmimet merren nga databaza, jo nga faqja
Fjalëkalimet ruhen të enkriptuara (BCrypt), hyrja me token JWT
Pas 5 fjalëkalimeve të gabuara hyrja bllokohet për 15 minuta
Në prodhim serveri nuk niset me sekretin ose fjalëkalimin standard të adminit
Fotot pranohen vetëm nëse janë vërtet JPG, PNG ose WebP (kontrollohen bajtet, jo emri), maksimumi 5 MB

Të tjera: demo online me të dhëna në shfletues, skedarë Docker dhe nginx, README.

2. Çfarë është provuar dhe çfarë jo
Pjesa	Gjendja
Frontend-i ndërtohet pa gabime	Provuar
Faqja hapet në Chrome pa gabime të kodit	Provuar
Versioni i parë i serverit	Provuar te pronari (u nis, krijoi databazën dhe adminin)
Ngarkimi i fotos nga paneli	Provuar vetëm me server të rremë: foto 2000×1000 u zvogëlua në rreth 5 KB, u ngarkua dhe u ruajt
Logjika e bllokimit të hyrjes dhe njohja e llojit të fotos	Provuar veçmas, jashtë serverit
Serveri me faturat, ngarkimin e fotove dhe sigurinë e re	Nuk është kompiluar nga unë (Maven nuk punon në mjedisin tim). Vetëm kontroll sintakse
Testet automatike (faturat, chatbot, bllokimi, foto)	Të shkruara, por asnjëherë të ekzekutuara
Docker dhe PostgreSQL	Të pa provuara
Testim në telefon të vërtetë	Nuk është bërë

Para çdo publikimi ekzekutoni mvn test në folderin backend dhe kontrolloni që del BUILD SUCCESS.

3. Fiskalizimi (e rëndësishme)
Faturat e programit nuk janë fatura fiskale. Nuk kanë NIVF as kod QR dhe në fatura është shkruar kjo qartë.
DevPos nuk ka API publike të dokumentuar që të kemi gjetur. Lidhja nuk u ndërtua, sepse një API e hamendësuar mund të sjellë gjoba.
Mos ndërprisni mënyrën e sotme të fiskalizimit (DevPos) derisa të ketë një integrim të konfirmuar nga DevPos, Tatimet ose kontabilisti.
TVSH 20% është supozuar për të gjitha produktet dhe duhet konfirmuar me kontabilistin.
Hapi tjetër: pyetja për DevPos (API zyrtare, autentikim, mjedis testimi, kosto) dhe për Tatimet (a lejohet lidhje e drejtpërdrejtë me CIS).
4. Probleme të njohura

Të larta

Nuk ka kufizim për porosi, regjistrime dhe chatbot, ndaj mund të spamohen. Vetëm hyrja është e kufizuar.
Tokeni skadon pas 12 orësh, por faqja vazhdon të tregojë përdoruesin si të hyrë. Nuk ka dalje automatike.
Nuk ka rikuperim fjalëkalimi, konfirmim emaili apo njoftim për porosi të reja.
Nuk ka domain, hosting, HTTPS, kopje rezervë. Docker nuk është provuar.

Të mesme 5. Koha e porosisë së tortave ("2 ditë përpara") shfaqet, por serveri nuk e kontrollon. 6. Nuk ka anulim fature dhe nuk ka faturë korrigjuese. 7. Stafi nuk e sheh skedën e faturave, por serveri i lejon ta lexojnë nga API-ja. 8. Databaza ruhet te backend\data dhe fotot te backend\uploads, brenda folderit nga ku niset serveri. Nëse nisni serverin nga një folder tjetër, ju del databazë e zbrazët. Bëni kopje rezervë të të dyjave. 9. Nuk ka faqe privatësie ose pëlqimi për të dhënat e klientëve. 10. Fotot e produkteve lidhen me një listë të shkruar në ProductCard.jsx (PRODUCT_IMAGES) dhe me fushën e fotos të produktit. Çelësat e listës duhet të jenë me shkronja të vogla, pa shkronja me theks (ë, ç) dhe pa hapësira në fund. Preferoni ngarkimin e fotos nga paneli.

5. Siguria e repo-s publike
Në repo nuk duhet të ketë .env, databazë, uploads, node_modules, çelësa ose fjalëkalime reale. .gitignore i përjashton.
Fjalëkalimi ChangeMe123! dhe sekreti shembull në application.properties janë vetëm shembuj. Para se faqja të dalë online, vendosni vlerat tuaja me TROKA_JWT_SECRET dhe TROKA_ADMIN_PASSWORD.
NUIS-i dhe emri ligjor i biznesit nuk janë vendosur ende (TROKA_NUIS, TROKA_LEGAL_NAME).
6. Çfarë mungon nga plani fillestar

Ndërtuesi i tortave me porosi, pikat e besnikërisë, vlerësimet, galeria, parapagimi (ekziston vetëm statusi), versioni në anglisht, raportet dhe fiskalizimi i vërtetë. Nuk është ERP: nuk ka stok, blerje, kontabilitet, rrogat apo inventar.

7. Radha e rekomanduar
mvn test, dhe rregullimi i çdo gabimi.
Menuja e vërtetë, fotot dhe logoja.
Kufizim për spam, dalje automatike kur skadon tokeni, kontrolli i kohës së porosisë, kufizimi i faturave për stafin.
Domain, hosting, HTTPS dhe kopje rezervë.
Përgjigja e DevPos/Tatimeve për fiskalizimin.
Njoftim me email për porosi të reja dhe rikuperim fjalëkalimi.
8. Repo publik dhe portfolio

Qëllimi: repo-ja është publike që ta shohin punëdhënësit, jo që kushdo ta përdorë për biznesin e vet.

Çfarë është bërë
Projekti është në GitHub (ftroka/Troka-Pastry) dhe është publik.
Zip-i që u ngarkua u kontrollua: nuk kishte .env, databazë, node_modules, çelësa ose fjalëkalime reale.
.gitignore përjashton data, uploads, .env, node_modules, dist, target.
Në kod ka vetëm vlera shembull (ChangeMe123!, sekret shembull). Në prodhim serveri nuk niset me to.
Telefoni dhe adresa e dyqanit janë informacion publik.
README ka një hyrje që e shpjegon projektin dhe ndarjen në pjesë.
Ky AUDIT.md është shkruar.
Pronari bëri ndryshime vetë (emri "Kryefaqja", fotot e produkteve) dhe i ngarkoi me git.
Çfarë nuk është bërë
Licenca: nuk ka LICENSE ose njoftim të drejtash. Pa të, nuk dihet nëse të tjerët mund ta përdorin kodin.
README për portfolio: mungon versioni në anglisht dhe pjesa "Çfarë kam mësuar".
Screenshot-e: nuk ka asnjë foto të faqes ose panelit në repo.
Dy degë: ekzistojnë main dhe master. Duhet mbajtur vetëm njëra.
Struktura: projekti është brenda folderit pasticeri-troka, jo në rrënjë të repo-s.
Kontrolli i sekreteve në GitHub: u kontrollua zip-i, jo commit-et e fundit në repo.
Testet: mvn test nuk është ekzekutuar kurrë. Nëse dalin gabime, repo-ja duket e prishur për ata që e shkarkojnë.
Ngarkimi i fotove nga paneli: është në zip-in e fundit, por nuk dihet nëse është marrë në repo.
Fotot e produkteve: lidhen me një listë të shkruar në ProductCard.jsx dhe fotot e tortave nuk shfaqen. Një punëdhënës mund ta shohë si gabim.
Pikat e hapura nga seksionet 3, 4 dhe 6 më lart (fiskalizimi, spam-i, domain dhe hosting).
Radha e rekomanduar
Shtoni LICENSE ose njoftimin "Të gjitha të drejtat e rezervuara" dhe ngarkoni AUDIT.md.
Mbani një degë të vetme dhe fshini tjetrën.
Ekzekutoni mvn test dhe rregulloni çdo gabim.
Shtoni 3-4 screenshot-e dhe README-n për portfolio (anglisht dhe shqip).
Rregulloni fotot e tortave, mundësisht duke përdorur ngarkimin nga paneli.