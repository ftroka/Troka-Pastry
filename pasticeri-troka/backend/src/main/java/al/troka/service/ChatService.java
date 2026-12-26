package al.troka.service;

import al.troka.domain.Product;
import al.troka.dto.Dtos.ChatResponse;
import al.troka.repo.ProductRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.text.Normalizer;
import java.util.*;

/**
 * Rule-based Albanian assistant for the shop. It answers from real shop data
 * (hours, address, products and prices from the database) so it never invents prices.
 * Anything it cannot answer is sent to a human by phone.
 *
 * Later this can be replaced by an LLM-backed implementation behind the same method.
 */
@Service
public class ChatService {

    private final ProductRepository products;
    private final String address, mobile, fixed, hours;

    private static final List<String> SUGGESTIONS = List.of(
            "Çfarë embëlsirash keni?", "Si bëhet dërgesa?", "Orari i punës", "Dua një tortë për ditëlindje");

    public ChatService(ProductRepository products,
                       @Value("${troka.shop.address}") String address,
                       @Value("${troka.shop.phone-mobile}") String mobile,
                       @Value("${troka.shop.phone-fixed}") String fixed,
                       @Value("${troka.shop.hours}") String hours) {
        this.products = products;
        this.address = address;
        this.mobile = mobile;
        this.fixed = fixed;
        this.hours = hours;
    }

    /** A price of 0 means the product is made to order and the price is agreed by phone. */
    private static String priceText(Product p) {
        if (p.getPrice() == null || p.getPrice().signum() <= 0) return "çmimi sipas porosisë";
        String unit = p.getUnit() == null || p.getUnit().isBlank() ? "" : " / " + p.getUnit();
        return p.getPrice().stripTrailingZeros().toPlainString() + " Lekë" + unit;
    }

    public ChatResponse reply(String rawMessage) {
        String m = normalize(rawMessage);

        if (hasAny(m, "pershendetje", "tungjatjeta", "miredita", "mirembrema", "hello", "ciao", "hi ", "hej")
                && m.length() < 25) {
            return answer("Përshëndetje! Mirë se vini te Pasticeri Troka 🍰 Si mund t'ju ndihmoj? "
                    + "Mund të pyesni për embëlsirat, çmimet, tortat, dërgesën ose orarin.");
        }
        if (hasAny(m, "orar", "hapur", "mbyllur", "sa ore", "kur hapet", "kur mbyllet", "hours")) {
            return answer("Orari ynë: " + hours + ".");
        }
        if (hasAny(m, "adres", "ku ndodheni", "ku jeni", "vendndodh", "lokacion", "harta", "ku gjendeni")) {
            return answer("Gjendemi në " + address + ". Ju presim çdo ditë!");
        }
        if (hasAny(m, "telefon", "numer", "whatsapp", "kontakt", "thirr", "nr ")) {
            return answer("Mund të na kontaktoni në " + mobile + " (celular/WhatsApp) ose " + fixed + ".");
        }
        if (hasAny(m, "dergese", "dergoni", "dergesa", "transport", "delivery", "sjellni", "ma sillni", "me dergese")) {
            return answer("Po, bëjmë dërgesa në Ballsh, në gjithë Mallakastrën, në Fier dhe në zona të tjera. "
                    + "Çmimi i transportit varet nga zona dhe nga sasia e porosisë, ndaj pasi të bëni porosinë "
                    + "ju kontaktojmë dhe bien dakord për çmimin bashkë. Mund të merrni edhe porosinë direkt në dyqan.");
        }
        if (hasAny(m, "pagese", "paguaj", "paguhet", "cash", "kesh", "western", "karte", "banke", "transfert", "pagoj")) {
            return answer("Mund të paguani me para në dorë (në dyqan ose në dorëzim) ose me Western Union. "
                    + "Për torta me porosi mund të kërkojmë një parapagim. Pagesa me kartë nuk është e disponueshme për momentin.");
        }
        if (hasAny(m, "torte", "ditelindj", "dasem", "pagezim", "event", "festim", "party", "nusen")) {
            return answer("Bëjmë torta me porosi për ditëlindje, dasma, pagëzime dhe festa të tjera. "
                    + "Për tortat është mirë të porosisni të paktën 2-3 ditë përpara. Shkruani në formën e porosisë "
                    + "madhësinë, shijen dhe mesazhin që dëshironi, ose na telefononi në " + mobile + ".");
        }
        if (hasAny(m, "si porosit", "si te porosit", "si bej porosi", "porosi", "porosis")) {
            return answer("Është e thjeshtë: zgjidhni produktet, shtojini në shportë dhe plotësoni formën e porosisë "
                    + "(emri, telefoni, marrje në dyqan ose dërgesë). Ne ju kontaktojmë për ta konfirmuar.");
        }

        List<Product> found = findProducts(m);
        if (!found.isEmpty()) {
            StringBuilder sb = new StringBuilder();
            for (Product p : found) {
                sb.append("• ").append(p.getName()).append(" – ").append(priceText(p));
                if (p.getDescription() != null && !p.getDescription().isBlank()) {
                    sb.append(" (").append(p.getDescription()).append(")");
                }
                sb.append("\n");
            }
            sb.append("Mund ta shtoni në shportë nga faqja e menusë.");
            return answer(sb.toString());
        }

        if (hasAny(m, "meny", "cfare keni", "produkte", "embelsir", "cmim", "sa kushton", "sa kushtojne", "katalog")) {
            List<Product> some = products.findByAvailableTrueOrderByNameAsc().stream().limit(8).toList();
            if (some.isEmpty()) {
                return answer("Menuja po përditësohet. Ju lutem na telefononi në " + mobile + ".");
            }
            StringBuilder sb = new StringBuilder("Disa nga produktet tona:\n");
            for (Product p : some) {
                sb.append("• ").append(p.getName()).append(" – ").append(priceText(p)).append("\n");
            }
            sb.append("Shihni të gjithë menunë te faqja \"Menuja\".");
            return answer(sb.toString());
        }

        return answer("Nuk jam i sigurt që e kuptova pyetjen. Për këtë ju lutem na telefononi në " + mobile
                + " dhe do t'ju ndihmojmë menjëherë. Mund të më pyesni edhe për produktet, dërgesën, pagesën ose orarin.");
    }

    private List<Product> findProducts(String m) {
        Set<String> tokens = new HashSet<>();
        for (String t : m.split("[^a-z0-9]+")) if (t.length() >= 4) tokens.add(t);
        if (tokens.isEmpty()) return List.of();
        List<Product> result = new ArrayList<>();
        for (Product p : products.findByAvailableTrueOrderByNameAsc()) {
            String name = normalize(p.getName());
            boolean hit = m.contains(name) || tokens.stream().anyMatch(name::contains);
            if (hit) result.add(p);
            if (result.size() == 3) break;
        }
        return result;
    }

    private static ChatResponse answer(String text) { return new ChatResponse(text, SUGGESTIONS); }

    private static boolean hasAny(String text, String... keys) {
        for (String k : keys) if (text.contains(k)) return true;
        return false;
    }

    static String normalize(String s) {
        String n = Normalizer.normalize(s.toLowerCase(Locale.ROOT), Normalizer.Form.NFD);
        return n.replaceAll("\\p{M}+", "").replace("ë", "e").replace("ç", "c").trim() + " ";
    }
}
