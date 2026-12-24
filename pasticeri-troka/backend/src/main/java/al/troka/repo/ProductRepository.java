package al.troka.repo;

import al.troka.domain.Product;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ProductRepository extends JpaRepository<Product, Long> {
    List<Product> findByAvailableTrueOrderByNameAsc();
    List<Product> findByAvailableTrueAndNameContainingIgnoreCase(String name);
    List<Product> findByFeaturedTrueAndAvailableTrue();
}
