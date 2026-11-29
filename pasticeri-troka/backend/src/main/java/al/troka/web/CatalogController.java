package al.troka.web;

import al.troka.domain.Category;
import al.troka.domain.Product;
import al.troka.dto.Dtos.ShopInfo;
import al.troka.repo.CategoryRepository;
import al.troka.repo.ProductRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

/** Public, read-only catalogue endpoints. */
@RestController
@RequestMapping("/api")
public class CatalogController {

    private final ProductRepository products;
    private final CategoryRepository categories;
    private final ShopInfo shop;

    public CatalogController(ProductRepository products, CategoryRepository categories,
                             @Value("${troka.shop.name}") String name,
                             @Value("${troka.shop.address}") String address,
                             @Value("${troka.shop.phone-mobile}") String mobile,
                             @Value("${troka.shop.phone-fixed}") String fixed,
                             @Value("${troka.shop.hours}") String hours) {
        this.products = products;
        this.categories = categories;
        this.shop = new ShopInfo(name, address, mobile, fixed, hours);
    }

    @GetMapping("/shop")
    public ShopInfo shop() { return shop; }

    @GetMapping("/categories")
    public List<Category> categories() { return categories.findAllByOrderBySortOrderAscNameAsc(); }

    @GetMapping("/products")
    public List<Product> products(@RequestParam(required = false) String q,
                                  @RequestParam(required = false) Boolean featured) {
        if (Boolean.TRUE.equals(featured)) return products.findByFeaturedTrueAndAvailableTrue();
        if (q != null && !q.isBlank()) return products.findByAvailableTrueAndNameContainingIgnoreCase(q.trim());
        return products.findByAvailableTrueOrderByNameAsc();
    }

    @GetMapping("/products/{id}")
    public Product product(@PathVariable Long id) {
        return products.findById(id).filter(Product::isAvailable)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Produkti nuk u gjet"));
    }
}
