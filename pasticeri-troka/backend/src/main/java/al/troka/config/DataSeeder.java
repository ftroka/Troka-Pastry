package al.troka.config;

import al.troka.domain.*;
import al.troka.repo.CategoryRepository;
import al.troka.repo.ProductRepository;
import al.troka.repo.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;

/**
 * On first start: creates the admin account and a few SAMPLE products so the site is not empty.
 * The sample prices are placeholders - replace them with the real menu in the admin panel.
 */
@Component
public class DataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);

    private final UserRepository users;
    private final CategoryRepository categories;
    private final ProductRepository products;
    private final PasswordEncoder encoder;
    private final String adminEmail, adminPassword;

    public DataSeeder(UserRepository users, CategoryRepository categories, ProductRepository products,
                      PasswordEncoder encoder,
                      @Value("${troka.admin.email}") String adminEmail,
                      @Value("${troka.admin.password}") String adminPassword) {
        this.users = users;
        this.categories = categories;
        this.products = products;
        this.encoder = encoder;
        this.adminEmail = adminEmail;
        this.adminPassword = adminPassword;
    }

    @Override
    public void run(String... args) {
        if (!users.existsByRole(Role.ADMIN)) {
            AppUser admin = new AppUser();
            admin.setFullName("Administrator");
            admin.setEmail(adminEmail.toLowerCase());
            admin.setPasswordHash(encoder.encode(adminPassword));
            admin.setRole(Role.ADMIN);
            users.save(admin);
            log.warn("Admin account created: {} - CHANGE THE PASSWORD (TROKA_ADMIN_PASSWORD) before going live!", adminEmail);
        }

        if (categories.count() == 0) {
            Category sweets = categories.save(new Category("Embëlsira", 1));
            Category cakes = categories.save(new Category("Torta", 2));
            Category traditional = categories.save(new Category("Tradicionale", 3));
            categories.save(new Category("Biskota", 4));
            categories.save(new Category("Pije", 5));

            if (products.count() == 0) {
                // The shop's menu. Price 0 = made to order (the price is agreed by phone).
                sample("Trileçe", "Embëlsirë tradicionale me qumësht", 100, "copë", ProductType.DESSERT, traditional, true, 0);
                sample("Bakllavë", "Me arra", 900, "kg", ProductType.DESSERT, traditional, false, 0);
                sample("Revani", "Embëlsirë tradicionale", 70, "copë", ProductType.DESSERT, traditional, true, 0);
                sample("Zupa", "Embëlsirë tradicionale", 60, "copë", ProductType.DESSERT, traditional, false, 0);
                sample("Tortë", null, 1500, "copë", ProductType.CAKE, cakes, false, 0);
                sample("Tortë ditëlindjeje", "Çmimi caktohet sipas porosisë: varet nga madhësia dhe dekorimi. Porosi 2-3 ditë përpara, telefononi për ofertë", 0, "copë", ProductType.CAKE, cakes, true, 48);
                sample("Tiramisu", null, 200, "porcion", ProductType.DESSERT, sweets, true, 0);
                log.info("Menu products created. Edit them in the admin panel.");
            }
        }
    }

    private void sample(String name, String desc, int price, String unit, ProductType type, Category cat, boolean featured, int lead) {
        Product p = new Product();
        p.setName(name);
        p.setDescription(desc);
        p.setPrice(BigDecimal.valueOf(price));
        p.setUnit(unit);
        p.setType(type);
        p.setCategory(cat);
        p.setFeatured(featured);
        p.setLeadTimeHours(lead);
        products.save(p);
    }
}
