package al.troka.web;

import al.troka.domain.*;
import al.troka.dto.Dtos.*;
import al.troka.repo.CategoryRepository;
import al.troka.repo.InvoiceRepository;
import al.troka.repo.OrderRepository;
import al.troka.repo.ProductRepository;
import al.troka.repo.UserRepository;
import al.troka.service.InvoiceService;
import al.troka.service.OrderService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/** Admin/staff panel API. /customers and /stats are ADMIN-only (see SecurityConfig). */
@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private static final ZoneId TIRANA = ZoneId.of("Europe/Tirane");

    private final ProductRepository products;
    private final CategoryRepository categories;
    private final OrderRepository orders;
    private final UserRepository users;
    private final OrderService orderService;
    private final InvoiceService invoiceService;
    private final InvoiceRepository invoiceRepo;

    public AdminController(ProductRepository products, CategoryRepository categories,
                           OrderRepository orders, UserRepository users, OrderService orderService,
                           InvoiceService invoiceService, InvoiceRepository invoiceRepo) {
        this.products = products;
        this.categories = categories;
        this.orders = orders;
        this.users = users;
        this.orderService = orderService;
        this.invoiceService = invoiceService;
        this.invoiceRepo = invoiceRepo;
    }

    // ---------- products ----------

    @GetMapping("/products")
    public List<Product> allProducts() { return products.findAll(); }

    @PostMapping("/products")
    @ResponseStatus(HttpStatus.CREATED)
    public Product createProduct(@Valid @RequestBody ProductRequest req) {
        return products.save(apply(new Product(), req));
    }

    @PutMapping("/products/{id}")
    public Product updateProduct(@PathVariable Long id, @Valid @RequestBody ProductRequest req) {
        Product p = products.findById(id).orElseThrow(() -> notFound("Produkti"));
        return products.save(apply(p, req));
    }

    @DeleteMapping("/products/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteProduct(@PathVariable Long id) {
        // Soft delete: old orders keep their snapshot, the product just disappears from the shop.
        Product p = products.findById(id).orElseThrow(() -> notFound("Produkti"));
        p.setAvailable(false);
        products.save(p);
    }

    private Product apply(Product p, ProductRequest r) {
        p.setName(r.name().trim());
        p.setDescription(r.description());
        p.setPrice(r.price());
        p.setImageUrl(r.imageUrl());
        p.setUnit(r.unit() == null || r.unit().isBlank() ? null : r.unit().trim());
        p.setType(r.type());
        p.setCategory(r.categoryId() == null ? null
                : categories.findById(r.categoryId()).orElseThrow(() -> notFound("Kategoria")));
        if (r.available() != null) p.setAvailable(r.available());
        if (r.featured() != null) p.setFeatured(r.featured());
        if (r.leadTimeHours() != null) p.setLeadTimeHours(r.leadTimeHours());
        return p;
    }

    // ---------- categories ----------

    @PostMapping("/categories")
    @ResponseStatus(HttpStatus.CREATED)
    public Category createCategory(@Valid @RequestBody CategoryRequest req) {
        return categories.save(new Category(req.name().trim(), req.sortOrder() == null ? 0 : req.sortOrder()));
    }

    // ---------- orders ----------

    @GetMapping("/orders")
    public List<CustomerOrder> allOrders(@RequestParam(required = false) OrderStatus status,
                                         @RequestParam(required = false) LocalDate date) {
        if (date != null) return orders.findByWantedDateOrderByCreatedAtAsc(date);
        if (status != null) return orders.findByStatusOrderByCreatedAtDesc(status);
        return orders.findAllByOrderByCreatedAtDesc();
    }

    @PatchMapping("/orders/{id}")
    public CustomerOrder updateOrder(@PathVariable Long id, @RequestBody OrderUpdateRequest req) {
        return orderService.update(id, req);
    }

    // ---------- invoices ----------

    /** Creates the invoice for an order (returns the existing one if it was already created). */
    @PostMapping("/orders/{id}/invoice")
    @ResponseStatus(HttpStatus.CREATED)
    public Invoice createInvoice(@PathVariable Long id) {
        return invoiceService.createForOrder(id);
    }

    @GetMapping("/invoices")
    public List<Invoice> invoices() { return invoiceRepo.findAllByOrderByIdDesc(); }

    @GetMapping("/invoices/{id}")
    public Invoice invoice(@PathVariable Long id) {
        return invoiceRepo.findById(id).orElseThrow(() -> notFound("Fatura"));
    }

    // ---------- customers & stats (ADMIN only) ----------

    @GetMapping("/customers")
    public List<CustomerView> customers() {
        return users.findAll().stream()
                .filter(u -> u.getRole() == Role.CUSTOMER)
                .map(u -> new CustomerView(u.getId(), u.getFullName(), u.getEmail(), u.getPhone(), u.getCreatedAt().toString()))
                .toList();
    }

    @GetMapping("/stats")
    @Transactional(readOnly = true)
    public StatsResponse stats() {
        LocalDate today = LocalDate.now(TIRANA);
        var all = orders.findAll();
        long ordersToday = all.stream()
                .filter(o -> o.getCreatedAt().atZone(TIRANA).toLocalDate().equals(today)).count();
        long fresh = all.stream().filter(o -> o.getStatus() == OrderStatus.NEW).count();
        BigDecimal revenue = all.stream()
                .filter(o -> o.getStatus() != OrderStatus.CANCELLED)
                .filter(o -> o.getCreatedAt().atZone(TIRANA).toLocalDate().equals(today))
                .map(CustomerOrder::getTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        long customers = users.findAll().stream().filter(u -> u.getRole() == Role.CUSTOMER).count();
        return new StatsResponse(ordersToday, fresh, revenue, customers);
    }

    /** Sales and customer figures for the charts in the admin panel (ADMIN only). Cancelled orders are not counted as sales. */
    @GetMapping("/analytics")
    @Transactional(readOnly = true)
    public AnalyticsResponse analytics(@RequestParam(defaultValue = "30") int days) {
        int range = Math.max(7, Math.min(days, 365));
        LocalDate today = LocalDate.now(TIRANA);
        LocalDate from = today.minusDays(range - 1L);

        List<CustomerOrder> all = orders.findAll();
        List<CustomerOrder> sales = all.stream().filter(o -> o.getStatus() != OrderStatus.CANCELLED).toList();

        // sales per day
        Map<LocalDate, BigDecimal> revenueByDay = new HashMap<>();
        Map<LocalDate, Long> ordersByDay = new HashMap<>();
        for (CustomerOrder o : sales) {
            LocalDate d = o.getCreatedAt().atZone(TIRANA).toLocalDate();
            revenueByDay.merge(d, o.getTotal(), BigDecimal::add);
            ordersByDay.merge(d, 1L, Long::sum);
        }

        // registered customers (running total)
        List<LocalDate> signups = users.findAll().stream()
                .filter(u -> u.getRole() == Role.CUSTOMER)
                .map(u -> u.getCreatedAt().atZone(TIRANA).toLocalDate())
                .toList();
        long running = signups.stream().filter(d -> d.isBefore(from)).count();
        Map<LocalDate, Long> signupsByDay = signups.stream()
                .filter(d -> !d.isBefore(from))
                .collect(Collectors.groupingBy(d -> d, Collectors.counting()));

        List<DayPoint> daily = new ArrayList<>();
        BigDecimal revenueInRange = BigDecimal.ZERO;
        long ordersInRange = 0;
        for (LocalDate d = from; !d.isAfter(today); d = d.plusDays(1)) {
            BigDecimal rev = revenueByDay.getOrDefault(d, BigDecimal.ZERO);
            long cnt = ordersByDay.getOrDefault(d, 0L);
            running += signupsByDay.getOrDefault(d, 0L);
            revenueInRange = revenueInRange.add(rev);
            ordersInRange += cnt;
            daily.add(new DayPoint(d.toString(), rev, cnt, running));
        }

        BigDecimal totalRevenue = sales.stream().map(CustomerOrder::getTotal).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal average = sales.isEmpty() ? BigDecimal.ZERO
                : totalRevenue.divide(BigDecimal.valueOf(sales.size()), 0, java.math.RoundingMode.HALF_UP);

        // best-selling products (by money, all time)
        Map<String, BigDecimal> productRevenue = new HashMap<>();
        Map<String, Long> productTimes = new HashMap<>();
        for (CustomerOrder o : sales) {
            for (OrderItem i : o.getItems()) {
                productRevenue.merge(i.getProductName(), i.getLineTotal(), BigDecimal::add);
                productTimes.merge(i.getProductName(), 1L, Long::sum);
            }
        }
        List<TopProduct> top = productRevenue.entrySet().stream()
                .sorted(Map.Entry.<String, BigDecimal>comparingByValue().reversed())
                .limit(6)
                .map(e -> new TopProduct(e.getKey(), e.getValue(), productTimes.getOrDefault(e.getKey(), 0L)))
                .toList();

        // orders by status (all orders)
        Map<OrderStatus, Long> byStatus = all.stream().collect(Collectors.groupingBy(CustomerOrder::getStatus, Collectors.counting()));
        List<StatusCount> statuses = byStatus.entrySet().stream()
                .sorted(Comparator.comparing(e -> e.getKey().ordinal()))
                .map(e -> new StatusCount(e.getKey().name(), e.getValue()))
                .toList();

        long totalCustomers = signups.size();
        return new AnalyticsResponse(range, totalRevenue, all.size(), totalCustomers, average,
                revenueInRange, ordersInRange, daily, top, statuses);
    }

    public record DayPoint(String date, BigDecimal revenue, long orders, long customers) {}
    public record TopProduct(String name, BigDecimal revenue, long timesOrdered) {}
    public record StatusCount(String status, long count) {}
    public record AnalyticsResponse(int days, BigDecimal totalRevenue, long totalOrders, long totalCustomers,
                                    BigDecimal averageOrder, BigDecimal revenueInRange, long ordersInRange,
                                    List<DayPoint> daily, List<TopProduct> topProducts, List<StatusCount> statuses) {}

    public record CustomerView(Long id, String fullName, String email, String phone, String createdAt) {}

    private static ResponseStatusException notFound(String what) {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, what + " nuk u gjet");
    }
}
